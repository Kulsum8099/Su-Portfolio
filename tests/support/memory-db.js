// A throwaway MongoDB for tests and demos. The server program is downloaded
// once (up to 900 MB on Windows) and kept in the user's cache folder.
import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

export async function startMemoryDatabase(name = `su_portfolio_${randomBytes(3).toString('hex')}_test`) {
  const mongo = await MongoMemoryServer.create();
  // Set before server/config.js is imported, so .env can never win.
  process.env.MONGODB_URI = mongo.getUri();
  process.env.MONGODB_DB_NAME = name;
  return { name, stop: () => mongo.stop() };
}
