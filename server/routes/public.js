import { pipeline } from 'node:stream/promises';
import { Router } from 'express';
import mongoose from 'mongoose';
import { SETTINGS } from '../../shared/cms/settings.js';
import { normalizeValues } from '../../shared/cms/fields.js';
import { EMAIL_PATTERN, SLUG_PATTERN } from '../../shared/content.js';
import { isPlainObject } from '../../shared/normalize.js';
import { readProject, readSite } from '../lib/content.js';
import { HttpError, notFound } from '../lib/http.js';
import {
  findFile, IMAGE_FORMATS, IMAGE_ID_PATTERN, IMAGE_WIDTHS, openFileStream, resizeImage,
} from '../lib/images.js';
import { LOGIN_WINDOW_MS } from '../models/LoginAttempt.js';
import { LoginAttempt, Message, Setting } from '../models/index.js';

export const publicRouter = Router();

// Browsers always revalidate (cheap 304s via ETag). CDNs that support
// CDN-Cache-Control may reuse a response for 5 seconds, which absorbs traffic
// spikes; a saved change reaches every visitor within that time, and the
// person who saved it sees it at once (the admin panel bypasses the cache).
// During a database outage they may keep showing the last saved content.
const cachePublic = (res) => res.set({ 'Cache-Control': 'no-cache', 'CDN-Cache-Control': 'max-age=5, stale-if-error=86400' });

publicRouter.get('/site', async (req, res) => {
  const site = await readSite();
  cachePublic(res);
  res.json(site);
});

publicRouter.get('/projects/:slug', async (req, res) => {
  const slug = String(req.params.slug).toLowerCase();
  const project = SLUG_PATTERN.test(slug) ? await readProject(slug) : null;
  if (!project) throw notFound('Project not found.');
  cachePublic(res);
  res.json({ project });
});

const MESSAGES_PER_WINDOW = 5;
const line = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max + 1) : '');

publicRouter.post('/messages', async (req, res) => {
  const body = isPlainObject(req.body) ? req.body : {};
  const stored = await Setting.findById('contact').select('data').lean();
  const { enabled } = normalizeValues(SETTINGS.contact.fields, stored?.data);
  if (!enabled) throw new HttpError(403, 'The contact form is switched off.', { code: 'form_disabled' });

  const message = { name: line(body.name, 100), email: line(body.email, 254).toLowerCase(), message: line(body.message, 5000) };
  const fields = {};
  if (!message.name || message.name.length > 100) fields.name = 'Enter a name of 100 characters or fewer.';
  if (!EMAIL_PATTERN.test(message.email) || message.email.length > 254) fields.email = 'Enter a valid email address.';
  if (message.message.length < 10 || message.message.length > 5000) fields.message = 'Write between 10 and 5000 characters.';
  if (Object.keys(fields).length) throw new HttpError(400, 'Some fields need attention.', { code: 'validation_failed', fields });

  // People never see this field; programs that fill in everything do.
  if (line(body.company, 200)) return res.status(201).json({ ok: true });

  const key = `message:${req.ip || 'unknown'}`;
  const since = new Date(Date.now() - LOGIN_WINDOW_MS);
  if ((await LoginAttempt.countDocuments({ key, createdAt: mongoose.trusted({ $gt: since }) })) >= MESSAGES_PER_WINDOW) {
    throw new HttpError(429, 'Too many messages. Try again in 15 minutes.', { code: 'rate_limited', headers: { 'Retry-After': '900' } });
  }
  await Promise.all([Message.create(message), LoginAttempt.create({ key })]);
  res.status(201).json({ ok: true });
});

publicRouter.get('/images/:id', async (req, res) => {
  const { id } = req.params;
  const width = req.query.w === undefined ? null : Number(req.query.w);
  const format = req.query.f;
  if (width !== null && (!IMAGE_WIDTHS.includes(width) || !Object.hasOwn(IMAGE_FORMATS, String(format)))) {
    throw notFound('Image size not available.');
  }
  const file = IMAGE_ID_PATTERN.test(id) ? await findFile(id) : null;
  if (!file) throw notFound('Image not found.');

  const contentType = file.metadata?.contentType ?? 'application/octet-stream';
  // Animated GIFs would lose their movement.
  const resized = width !== null && contentType.startsWith('image/') && contentType !== 'image/gif';
  const etag = resized ? `"${id}-${width}-${format}"` : `"${id}"`;
  res.set({
    'Content-Type': resized ? IMAGE_FORMATS[format] : contentType,
    // Uploads never change (a new upload gets a new id), so cache forever.
    'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
    ETag: etag,
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    'Cross-Origin-Resource-Policy': 'cross-origin',
  });
  if (contentType === 'application/pdf') res.set('Content-Disposition', `inline; filename="${file.filename}"`);
  if (req.get('if-none-match') === etag) return res.status(304).end();

  if (resized) return res.end(req.method === 'HEAD' ? undefined : await resizeImage(id, width, format));

  res.set('Content-Length', String(file.length));
  if (req.method === 'HEAD') return res.end();
  try {
    await pipeline(openFileStream(id), res);
  } catch (error) {
    // The visitor navigating away mid-download is not an error worth logging.
    if (error?.code !== 'ERR_STREAM_PREMATURE_CLOSE') throw error;
  }
});
