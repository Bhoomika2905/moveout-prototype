import mongoose from 'mongoose';
import { CATS, CONDS, STATUSES, AREAS } from '../lib/constants.js';

const listingSchema = new mongoose.Schema({
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 70 },
  desc: { type: String, trim: true, maxlength: 2000, default: '' },
  cat: { type: String, enum: CATS, required: true },
  cond: { type: String, enum: CONDS, required: true },
  price: { type: Number, required: true, min: 0, max: 9999 },
  area: { type: String, enum: Object.keys(AREAS), required: true },
  moveout: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // seller's move-out date, local YYYY-MM-DD
  status: { type: String, enum: STATUSES, default: 'Available' },
  imageUrl: String,
  // How the photo sits in its 4:3 frame, chosen by the seller: the point of the photo to keep in view
  // (x, y as 0-100 percent, like CSS object-position), a zoom from 1 to 3, or fit to show the whole photo.
  imagePos: {
    type: { x: Number, y: Number, zoom: Number, fit: Boolean, _id: false },
    default: undefined,
  },
  art: String, // illustration key used when there is no photo (seed data)
  tone: { type: Number, default: 1 },
  aiFilled: { type: Boolean, default: false },
  deleted: { type: Boolean, default: false },
  reportCount: { type: Number, default: 0 },
  soldAt: Date,
  // Set when an admin takes the listing down (it is also marked deleted). The seller sees the reason.
  removedByAdmin: { type: Boolean, default: false },
  adminReason: String,
}, { timestamps: true });

listingSchema.index({ title: 'text', desc: 'text', cat: 'text' });
listingSchema.index({ cat: 1, cond: 1, status: 1 });

export const Listing = mongoose.model('Listing', listingSchema);
