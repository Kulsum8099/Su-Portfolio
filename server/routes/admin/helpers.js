import mongoose from 'mongoose';
import { isPlainObject } from '../../../shared/normalize.js';
import { badRequest, notFound } from '../../lib/http.js';

export const bodyOf = (req) => (isPlainObject(req.body) ? req.body : {});
/** The version the editor started from; absent when a script saves. */
export const revisionOf = (req) => bodyOf(req).revision;

export async function findById(Model, id, noun) {
  const doc = mongoose.isObjectIdOrHexString(id) ? await Model.findById(id).lean() : null;
  if (!doc) throw notFound(`${noun} not found.`);
  return doc;
}

/** Stores the order of `ids`, as dragged into place in the admin panel. */
export async function saveOrder(Model, req) {
  const { ids } = bodyOf(req);
  const valid = Array.isArray(ids) && ids.length <= 500 && ids.every((id) => typeof id === 'string' && mongoose.isObjectIdOrHexString(id));
  if (!valid) throw badRequest('Send the ids in their new order.');
  const unique = [...new Set(ids)];
  if (unique.length === 0) return;
  await Model.bulkWrite(
    unique.map((id, order) => ({ updateOne: { filter: { _id: id }, update: { $set: { order } }, timestamps: false } })),
  );
}
