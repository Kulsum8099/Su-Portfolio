import mongoose from 'mongoose';
import { IMAGE_BUCKET } from '../../server/lib/images.js';
import { allModels } from '../../server/models/index.js';

const NAMESPACE_EXISTS = 48;

async function ensure(create) {
  try {
    await create();
  } catch (error) {
    if (error?.code !== NAMESPACE_EXISTS) throw error;
  }
}

/** Creates every collection and index the app relies on. Returns their names. */
export async function ensureCollections() {
  const { db } = mongoose.connection;
  for (const model of allModels) {
    await ensure(() => model.createCollection());
    await model.createIndexes();
  }
  // GridFS bucket for uploads (the driver's standard indexes).
  await ensure(() => db.createCollection(`${IMAGE_BUCKET}.files`));
  await ensure(() => db.createCollection(`${IMAGE_BUCKET}.chunks`));
  await db.collection(`${IMAGE_BUCKET}.files`).createIndex({ filename: 1, uploadDate: 1 });
  await db.collection(`${IMAGE_BUCKET}.chunks`).createIndex({ files_id: 1, n: 1 }, { unique: true });
  return [...allModels.map((model) => model.collection.collectionName), IMAGE_BUCKET];
}
