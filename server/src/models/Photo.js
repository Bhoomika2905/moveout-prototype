import mongoose from 'mongoose';

// Listing photos live in MongoDB, not on the server's disk, so they survive restarts and redeploys
// on hosts whose disk is wiped (Render, Railway and similar). The browser shrinks each photo to at
// most 1280 px before upload, so one is usually 100-400 KB, well under MongoDB's 16 MB document limit.
const photoSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // e.g. 3f2a...9c.jpg, served at /uploads/<name>
  mime: { type: String, required: true },
  data: { type: Buffer, required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: { createdAt: true, updatedAt: false } });

export const Photo = mongoose.model('Photo', photoSchema);

export const PHOTO_NAME = /^[a-f0-9]{32}\.(jpg|jpeg|png|webp|gif)$/;
