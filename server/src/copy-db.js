// Copies every collection (users, listings, chats, reports, photos…) from one MongoDB to another,
// e.g. from the local database to MongoDB Atlas, with their indexes.
//
//   npm run copy-to-atlas          copies MONGODB_URI (local) -> ATLAS_URI, refuses if Atlas already has data
//   npm run copy-to-atlas -- --replace   also overwrites collections that already exist in Atlas
//
// Connection strings are read from server/.env and never printed.
import mongoose from 'mongoose';
import { config } from './config.js';

const from = process.env.COPY_FROM_URI || config.mongoUri;
const to = process.env.ATLAS_URI;
const replace = process.argv.includes('--replace');
const hide = (u) => u.replace(/\/\/[^@]*@/, '//***@').replace(/\?.*$/, '');

if (!to) {
  console.error('[copy] Add ATLAS_URI=<your Atlas connection string> to server/.env first.');
  process.exit(1);
}
if (to === from) {
  console.error('[copy] ATLAS_URI is the same database as MONGODB_URI. Nothing to copy.');
  process.exit(1);
}

const { MongoClient } = mongoose.mongo;
const src = new MongoClient(from);
const dst = new MongoClient(to, { serverSelectionTimeoutMS: 20000 });
try {
  await src.connect();
  try {
    await dst.connect();
  } catch (err) {
    console.error(`[copy] Couldn't connect to Atlas: ${err.message}`);
    console.error('[copy] Check the password in ATLAS_URI and that Network Access in Atlas allows your IP (or 0.0.0.0/0).');
    process.exit(1);
  }
  const sdb = src.db(config.mongoDb);
  const ddb = dst.db(config.mongoDb);
  console.log(`[copy] ${hide(from)} -> ${hide(to)} (database "${config.mongoDb}")`);

  const cols = (await sdb.listCollections({}, { nameOnly: true }).toArray())
    .map((c) => c.name).filter((n) => !n.startsWith('system.'));
  const existing = new Set((await ddb.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));
  const clash = [];
  for (const n of cols) if (existing.has(n) && (await ddb.collection(n).estimatedDocumentCount()) > 0) clash.push(n);
  if (clash.length && !replace) {
    console.error(`[copy] Atlas already has data in: ${clash.join(', ')}. Nothing was copied.`);
    console.error('[copy] Run "npm run copy-to-atlas -- --replace" to overwrite those collections with your local data.');
    process.exit(1);
  }

  for (const name of cols) {
    const docs = await sdb.collection(name).find({}).toArray();
    const target = ddb.collection(name);
    if (existing.has(name)) await target.drop();
    for (let i = 0; i < docs.length; i += 500) await target.insertMany(docs.slice(i, i + 500), { ordered: true });
    const indexes = (await sdb.collection(name).indexes()).filter((ix) => ix.name !== '_id_');
    if (indexes.length) {
      await target.createIndexes(indexes.map(({ v, ns, ...ix }) => ix)); // eslint-disable-line no-unused-vars
    }
    const copied = await target.countDocuments();
    console.log(`[copy] ${name}: ${copied}/${docs.length} documents, ${indexes.length} index(es)`);
    if (copied !== docs.length) throw new Error(`count mismatch in ${name}`);
  }
  console.log('[copy] Done. Every collection matches.');
} finally {
  await src.close();
  await dst.close();
}
