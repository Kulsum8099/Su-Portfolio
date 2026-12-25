// Brings a database up to date: creates missing collections and indexes, and
// stores the starter content (pages, sections, settings, services, FAQs) where
// there is none. Existing content is never changed or removed; repeat freely.
//   npm run db:migrate -- --dry-run     # only lists what would be added
//   npm run db:migrate
import mongoose from 'mongoose';
import { installStarter } from '../server/lib/content.js';
import { runWithDatabase } from './lib/cli.js';
import { ensureCollections } from './lib/collections.js';

const dryRun = process.argv.includes('--dry-run');

await runWithDatabase(async () => {
  const { databaseName } = mongoose.connection.db;
  console.log(`\nDatabase "${databaseName}"${dryRun ? ' (dry run, nothing is written)' : ''}`);
  if (!dryRun) await ensureCollections();
  const { created } = await installStarter({ dryRun });
  if (created.length === 0) console.log('✔ Already up to date.');
  else console.log(`${dryRun ? 'Would add' : '✔ Added'} ${created.length}:\n  ${created.join('\n  ')}`);
});
