import mongoose from 'mongoose';
import { REPORT_REASONS } from '../lib/constants.js';

const reportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  kind: { type: String, enum: ['listing', 'user', 'message'], required: true },
  target: { type: mongoose.Schema.Types.ObjectId, required: true },
  reason: { type: String, enum: REPORT_REASONS, required: true },
  detail: { type: String, maxlength: 1000 },
  // open until an admin acts: "removed" (listing taken down) or "dismissed" (report rejected).
  status: { type: String, enum: ['open', 'removed', 'dismissed'], default: 'open' },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolvedAt: Date,
}, { timestamps: true });

reportSchema.index({ reporter: 1, kind: 1, target: 1 }, { unique: true });

export const Report = mongoose.model('Report', reportSchema);
