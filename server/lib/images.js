// Uploaded files live in MongoDB GridFS (bucket "images"), so the project
// needs no extra storage service. Files never change: replacing an image
// uploads a new one, and the media library deletes files nothing uses.
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { uploadUsers } from '../models/index.js';

export const IMAGE_BUCKET = 'images';
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
// Ids are 128 random bits rather than ObjectIds: ObjectIds are partly
// predictable, which would let someone guess the URLs of images that only
// unpublished drafts use.
export const IMAGE_ID_PATTERN = /^[a-f0-9]{32}$/;

/** Sizes the site asks for. Anything else is refused, so nobody can fill the cache. */
export const IMAGE_WIDTHS = [96, 240, 480, 768, 1080, 1440, 1920];
export const IMAGE_FORMATS = { avif: 'image/avif', webp: 'image/webp' };

/**
 * Identifies a file from its first bytes instead of trusting the client's
 * Content-Type. SVG is intentionally unsupported (it can carry script).
 */
export function detectFileType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  const ascii = (start, end) => buffer.subarray(start, end).toString('latin1');
  if (ascii(0, 5) === '%PDF-') return 'application/pdf';
  if (ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a') return 'image/gif';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (ascii(4, 8) === 'ftyp' && ['avif', 'avis'].includes(ascii(8, 12))) return 'image/avif';
  return null;
}

const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: IMAGE_BUCKET });
const files = () => mongoose.connection.db.collection(`${IMAGE_BUCKET}.files`);
// Loaded on first use: most requests never touch an image.
const sharp = async () => (await import('sharp')).default;

export async function saveFile(buffer, { contentType, filename, uploadedBy }) {
  let size = {};
  if (contentType.startsWith('image/')) {
    try {
      const { autoOrient } = await (await sharp())(buffer).metadata();
      size = { width: autoOrient.width, height: autoOrient.height };
    } catch {
      return null; // the header looked right but the picture is damaged
    }
  }
  const id = randomBytes(16).toString('hex');
  const stream = bucket().openUploadStreamWithId(id, filename, {
    metadata: { contentType, uploadedBy, alt: '', ...size },
  });
  await new Promise((resolve, reject) => {
    stream.once('finish', resolve);
    stream.once('error', reject);
    stream.end(buffer);
  });
  return findFile(id);
}

export const findFile = (id) => files().findOne({ _id: id });
export const openFileStream = (id) => bucket().openDownloadStream(id);

/** A smaller copy in a modern format. Results are cached for good by the CDN. */
export async function resizeImage(id, width, format) {
  const chunks = [];
  for await (const chunk of openFileStream(id)) chunks.push(chunk);
  const image = (await sharp())(Buffer.concat(chunks)).rotate().resize({ width, withoutEnlargement: true });
  return format === 'avif' ? image.avif({ quality: 55, effort: 3 }).toBuffer() : image.webp({ quality: 78 }).toBuffer();
}

export const serializeFile = (file) => ({
  id: String(file._id),
  url: `/api/images/${file._id}`,
  name: file.filename,
  size: file.length,
  contentType: file.metadata?.contentType ?? '',
  alt: file.metadata?.alt ?? '',
  width: file.metadata?.width ?? null,
  height: file.metadata?.height ?? null,
  uploadedAt: file.uploadDate,
});

/** Ids of every upload some document (or saved earlier version) refers to. */
export async function usedUploads(models = uploadUsers) {
  const lists = await Promise.all(models.map((Model) => Model.distinct('uploads')));
  return new Set(lists.flat());
}

export const listFiles = () => files().find().sort({ uploadDate: -1 }).limit(1000).toArray();
export const setFileAlt = (id, alt) =>
  files().findOneAndUpdate({ _id: id }, { $set: { 'metadata.alt': alt } }, { returnDocument: 'after' });

export async function deleteFile(id) {
  try {
    await bucket().delete(id);
  } catch (error) {
    // Already gone is fine; anything else is worth knowing about.
    if (!/FileNotFound|not found/i.test(error?.message ?? '')) throw error;
  }
}
