// Saves a copy of the whole database in backups/ (git-ignored). Read-only.
//   npm run db:backup
//   npm run db:restore -- backups/<file>.json.gz   # disposable databases only
import { createWriteStream } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { finished } from 'node:stream/promises';
import { createGzip, gunzipSync } from 'node:zlib';
import mongoose from 'mongoose';
import { isDisposableDbName } from '../server/db.js';
import { runWithDatabase } from './lib/cli.js';

const { EJSON } = mongoose.mongo.BSON;
// Sign-in sessions and rate-limit counters are temporary; copying them only spreads secrets.
const SKIP = new Set(['sessions', 'loginattempts']);
const [mode, file] = process.argv.slice(2);

async function backup() {
  const { db } = mongoose.connection;
  await mkdir('backups', { recursive: true });
  const path = `backups/${db.databaseName}-${new Date().toISOString().replace(/[:.]/g, '-')}.json.gz`;
  const gzip = createGzip();
  const output = createWriteStream(path, { mode: 0o600 });
  gzip.pipe(output);
  let count = 0;
  for (const { name, type } of await db.listCollections().toArray()) {
    if (type !== 'collection' || name.startsWith('system.') || SKIP.has(name)) continue;
    for await (const document of db.collection(name).find()) {
      // One document per line keeps memory use low.
      gzip.write(`${EJSON.stringify({ c: name, d: document }, { relaxed: false })}\n`);
      count += 1;
    }
  }
  gzip.end();
  await finished(output);
  console.log(`✔ Saved ${count} documents to ${path}`);
}

async function restore() {
  const { db } = mongoose.connection;
  if (!file) throw new Error('Say which backup to restore: npm run db:restore -- backups/<file>.json.gz');
  if (!isDisposableDbName(db.databaseName)) {
    throw new Error(`"${db.databaseName}" may hold live data. Restoring replaces everything, so it only works on databases whose name ends in _staging, _preview, _test or _dev.`);
  }
  const rows = gunzipSync(await readFile(file)).toString('utf8').split('\n').filter(Boolean).map((line) => EJSON.parse(line, { relaxed: false }));
  const byCollection = Map.groupBy(rows, (row) => row.c);
  for (const [name, documents] of byCollection) {
    await db.collection(name).deleteMany({});
    await db.collection(name).insertMany(documents.map((row) => row.d));
  }
  console.log(`✔ Restored ${rows.length} documents into "${db.databaseName}".`);
}

await runWithDatabase(mode === 'restore' ? restore : backup);
