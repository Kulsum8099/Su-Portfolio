// Creates every collection and index the app relies on. Safe to re-run.
//   npm run db:init
import mongoose from 'mongoose';
import { runWithDatabase } from './lib/cli.js';
import { ensureCollections } from './lib/collections.js';

await runWithDatabase(async () => {
  const names = await ensureCollections();
  console.log(`✔ ${names.length} collections: ${names.join(', ')}`);
  console.log(`\nDatabase "${mongoose.connection.db.databaseName}" is ready.`);
});
