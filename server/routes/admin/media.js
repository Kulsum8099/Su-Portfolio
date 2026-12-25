import express, { Router } from 'express';
import { HttpError, notFound } from '../../lib/http.js';
import {
  deleteFile, detectFileType, findFile, IMAGE_ID_PATTERN, listFiles, MAX_UPLOAD_BYTES, saveFile, serializeFile,
  setFileAlt, usedUploads,
} from '../../lib/images.js';
import { Revision, uploadUsers } from '../../models/index.js';
import { bodyOf } from './helpers.js';

export const mediaRouter = Router();
const liveUsers = uploadUsers.filter((Model) => Model !== Revision);

mediaRouter.get('/', async (req, res) => {
  const [files, used] = await Promise.all([listFiles(), usedUploads(liveUsers)]);
  res.json({ files: files.map((file) => ({ ...serializeFile(file), used: used.has(String(file._id)) })) });
});

mediaRouter.post('/', express.raw({ type: ['image/*', 'application/pdf'], limit: MAX_UPLOAD_BYTES }), async (req, res) => {
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    throw new HttpError(400, 'Send the file as the request body.', { code: 'invalid_upload' });
  }
  const contentType = detectFileType(req.body);
  const unsupported = new HttpError(415, 'Use a JPEG, PNG, WebP, GIF or AVIF image, or a PDF.', { code: 'unsupported_file' });
  if (!contentType) throw unsupported;
  const filename = String(req.get('x-file-name') ?? '').replace(/[^\w.-]+/g, '-').slice(0, 120) || 'file';
  const file = await saveFile(req.body, { contentType, filename, uploadedBy: req.admin.id });
  if (!file) throw unsupported;
  res.status(201).json({ file: serializeFile(file) });
});

const idOf = (req) => {
  if (!IMAGE_ID_PATTERN.test(req.params.id)) throw notFound('File not found.');
  return req.params.id;
};

mediaRouter.patch('/:id', async (req, res) => {
  const { alt } = bodyOf(req);
  const file = await setFileAlt(idOf(req), typeof alt === 'string' ? alt.trim().slice(0, 300) : '');
  if (!file) throw notFound('File not found.');
  res.json({ file: serializeFile(file) });
});

mediaRouter.delete('/:id', async (req, res) => {
  const id = idOf(req);
  if (!(await findFile(id))) throw notFound('File not found.');
  if ((await usedUploads(liveUsers)).has(id)) {
    throw new HttpError(409, 'This file is still used on the site. Replace it there first.', { code: 'in_use' });
  }
  await deleteFile(id);
  res.status(204).end();
});
