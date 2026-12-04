// One-time move: copies photos saved in server/uploads (before photos moved into MongoDB) into the
// database under the same names, so existing listings keep their pictures. Safe to run again.
import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { config } from './config.js';
import { UPLOAD_DIR } from './paths.js';
import { Photo, PHOTO_NAME } from './models/Photo.js';
import { Listing } from './models/Listing.js';

const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };

await mongoose.connect(config.mongoUri, { dbName: config.mongoDb });
let names = [];
try { names = (await fs.readdir(UPLOAD_DIR)).filter((n) => PHOTO_NAME.test(n)); } catch { /* no folder */ }
let added = 0;
for (const name of names) {
  if (await Photo.exists({ name })) continue;
  const listing = await Listing.findOne({ imageUrl: `/uploads/${name}` }, 'seller').lean();
  const data = await fs.readFile(path.join(UPLOAD_DIR, name));
  await Photo.create({ name, mime: MIME[path.extname(name)], data, owner: listing?.seller });
  added += 1;
}
console.log(`[photos] ${added} photo(s) copied into the database, ${names.length - added} already there.`);
await mongoose.disconnect();
