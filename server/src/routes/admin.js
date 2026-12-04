import { Router } from 'express';
import mongoose from 'mongoose';
import { Listing } from '../models/Listing.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import { Message } from '../models/Message.js';
import { config } from '../config.js';
import { CATS } from '../lib/constants.js';
import { requireAdmin } from '../middleware/auth.js';
import { serializeListing } from './listings.js';

// Admin tools: every listing (including sold, expired, hidden and removed ones) and the report queue.
// Only accounts in ADMIN_EMAILS get past requireAdmin.
const router = Router();
router.use(requireAdmin);

const isId = (v) => mongoose.isValidObjectId(v);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function adminListing(l) {
  return {
    ...serializeListing(l, null),
    seller: { id: l.seller?._id, name: l.seller?.name, email: l.seller?.isSample ? null : l.seller?.email, isSample: Boolean(l.seller?.isSample) },
    reportCount: l.reportCount,
    removedByAdmin: l.removedByAdmin,
    adminReason: l.adminReason || '',
  };
}

const reportOut = (r) => ({
  id: r._id, reason: r.reason, detail: r.detail || '', status: r.status, createdAt: r.createdAt,
  reporter: r.reporter ? { id: r.reporter._id, name: r.reporter.name, email: r.reporter.email } : null,
});

router.get('/summary', async (req, res) => {
  const [openReports, hidden, removed, total] = await Promise.all([
    Report.countDocuments({ status: 'open' }),
    Listing.countDocuments({ deleted: false, reportCount: { $gte: config.reportHideThreshold } }),
    Listing.countDocuments({ removedByAdmin: true }),
    Listing.countDocuments({}),
  ]);
  res.json({ openReports, hidden, removed, total, hideThreshold: config.reportHideThreshold });
});

// The report queue: open reports grouped by what was reported, most-reported first.
router.get('/reports', async (req, res) => {
  const reports = await Report.find({ status: 'open' }).sort({ createdAt: -1 }).populate('reporter', 'name email').lean();
  const groups = new Map();
  for (const r of reports) {
    const key = `${r.kind}:${r.target}`;
    if (!groups.has(key)) groups.set(key, { kind: r.kind, targetId: r.target, reports: [] });
    groups.get(key).reports.push(reportOut(r));
  }
  const ids = (kind) => [...groups.values()].filter((g) => g.kind === kind).map((g) => g.targetId);
  const [listings, users, messages] = await Promise.all([
    Listing.find({ _id: { $in: ids('listing') } }).populate('seller', 'name email isSample'),
    User.find({ _id: { $in: ids('user') } }, 'name email'),
    Message.find({ _id: { $in: ids('message') } }).populate('sender', 'name email').lean(),
  ]);
  const byId = (arr) => new Map(arr.map((x) => [String(x._id), x]));
  const L = byId(listings); const U = byId(users); const M = byId(messages);
  const items = [...groups.values()].map((g) => {
    const t = String(g.targetId);
    if (g.kind === 'listing') return { ...g, listing: L.get(t) ? adminListing(L.get(t)) : null };
    if (g.kind === 'user') return { ...g, user: U.get(t) ? { id: t, name: U.get(t).name, email: U.get(t).email } : null };
    const m = M.get(t);
    return { ...g, message: m ? { id: t, text: m.text, conversationId: m.conversation, sender: m.sender && { id: m.sender._id, name: m.sender.name, email: m.sender.email } } : null };
  });
  items.sort((a, b) => b.reports.length - a.reports.length);
  res.json({ items });
});

// Every listing, newest first, with filters for the admin table.
router.get('/listings', async (req, res) => {
  const { q = '', show = 'all', cat = 'All' } = req.query;
  const filter = {};
  if (show === 'reported') filter.reportCount = { $gt: 0 };
  if (show === 'hidden') Object.assign(filter, { deleted: false, reportCount: { $gte: config.reportHideThreshold } });
  if (show === 'removed') filter.removedByAdmin = true;
  if (show === 'live') Object.assign(filter, { deleted: false, status: { $ne: 'Sold' } });
  if (show === 'sold') filter.status = 'Sold';
  if (CATS.includes(cat)) filter.cat = cat;
  const words = String(q).trim().split(/\s+/).filter(Boolean).slice(0, 6);
  if (words.length) {
    const sellers = await User.find({ $or: words.map((w) => ({ $or: [{ name: new RegExp(escapeRe(w), 'i') }, { email: new RegExp(escapeRe(w), 'i') }] })) }, '_id');
    filter.$or = [
      { $and: words.map((w) => ({ $or: [{ title: new RegExp(escapeRe(w), 'i') }, { desc: new RegExp(escapeRe(w), 'i') }] })) },
      { seller: { $in: sellers.map((s) => s._id) } },
    ];
  }
  const listings = await Listing.find(filter).sort({ createdAt: -1 }).limit(500).populate('seller', 'name email isSample');
  res.json({ listings: listings.map(adminListing) });
});

// All reports ever filed about one listing, for the detail panel.
router.get('/listings/:id/reports', async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Listing not found.' });
  const reports = await Report.find({ kind: 'listing', target: req.params.id }).sort({ createdAt: -1 }).populate('reporter', 'name email').lean();
  res.json({ reports: reports.map(reportOut) });
});

const resolve = (kind, target, status, admin) => Report.updateMany(
  { kind, target, status: 'open' },
  { status, resolvedBy: admin._id, resolvedAt: new Date() },
);

// Take a listing down. It disappears everywhere; the seller sees it as removed, with the reason.
router.post('/listings/:id/remove', async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Listing not found.' });
  const reason = String(req.body.reason || '').trim().slice(0, 300) || 'Removed after a report.';
  const l = await Listing.findByIdAndUpdate(req.params.id, { deleted: true, removedByAdmin: true, adminReason: reason }, { new: true })
    .populate('seller', 'name email isSample');
  if (!l) return res.status(404).json({ error: 'Listing not found.' });
  await resolve('listing', l._id, 'removed', req.user);
  res.json({ listing: adminListing(l) });
});

// Put a removed listing back and clear its reports, so it shows in Browse again.
router.post('/listings/:id/restore', async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Listing not found.' });
  const l = await Listing.findById(req.params.id).populate('seller', 'name email isSample');
  if (!l) return res.status(404).json({ error: 'Listing not found.' });
  if (l.deleted && !l.removedByAdmin) return res.status(409).json({ error: 'The seller deleted this listing, so it can only come back if they relist it.' });
  Object.assign(l, { deleted: false, removedByAdmin: false, adminReason: undefined, reportCount: 0 });
  await l.save();
  await resolve('listing', l._id, 'dismissed', req.user);
  res.json({ listing: adminListing(l) });
});

// Reject the open reports about something. A listing's report count resets, so it shows in Browse again.
router.post('/reports/dismiss', async (req, res) => {
  const { kind, targetId } = req.body;
  if (!['listing', 'user', 'message'].includes(kind) || !isId(targetId)) return res.status(400).json({ error: 'Nothing to dismiss.' });
  const { modifiedCount } = await resolve(kind, targetId, 'dismissed', req.user);
  if (kind === 'listing') await Listing.updateOne({ _id: targetId }, { reportCount: 0 });
  res.json({ dismissed: modifiedCount });
});

export default router;
