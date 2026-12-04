import { Router } from 'express';
import mongoose from 'mongoose';
import { Report } from '../models/Report.js';
import { Listing } from '../models/Listing.js';
import { User } from '../models/User.js';
import { REPORT_REASONS } from '../lib/constants.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Report a listing, user or message. Listings with 3+ reports are hidden until an admin reviews them.
router.post('/reports', requireAuth, async (req, res) => {
  const { kind, targetId, reason } = req.body;
  const detail = String(req.body.detail || '').trim().slice(0, 1000);
  if (!['listing', 'user', 'message'].includes(kind) || !mongoose.isValidObjectId(targetId)) return res.status(400).json({ error: 'Nothing to report.' });
  if (!REPORT_REASONS.includes(reason)) return res.status(400).json({ error: 'Choose a reason.' });
  try {
    await Report.create({ reporter: req.user._id, kind, target: targetId, reason, detail });
  } catch (err) {
    if (err.code === 11000) return res.json({ ok: true, duplicate: true });
    throw err;
  }
  if (kind === 'listing') await Listing.updateOne({ _id: targetId }, { $inc: { reportCount: 1 } });
  res.status(201).json({ ok: true });
});

router.post('/users/:id/block', requireAuth, async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id) || id === String(req.user._id) || !(await User.exists({ _id: id }))) return res.status(400).json({ error: "Can't block that user." });
  req.user.blocked.addToSet(id);
  await req.user.save();
  res.json({ blocked: true });
});

router.delete('/users/:id/block', requireAuth, async (req, res) => {
  req.user.blocked.pull(req.params.id);
  await req.user.save();
  res.json({ blocked: false });
});

export default router;
