import { Router } from 'express';
import mongoose from 'mongoose';
import { Listing } from '../models/Listing.js';
import { Conversation } from '../models/Conversation.js';
import { config } from '../config.js';
import { AREAS, CATS, CONDS, STATUSES, ART_FOR, todayISO } from '../lib/constants.js';
import { suggestPrice } from '../lib/pricing.js';
import { requireAuth, requireVerified } from '../middleware/auth.js';

const router = Router();
const isId = (v) => mongoose.isValidObjectId(v);

export function serializeListing(l, viewer) {
  const seller = l.seller && l.seller._id ? l.seller : { _id: l.seller };
  return {
    id: l._id,
    title: l.title,
    desc: l.desc,
    cat: l.cat,
    cond: l.cond,
    price: l.price,
    area: l.area,
    dist: AREAS[l.area] ?? 1,
    moveout: l.moveout,
    status: l.deleted ? 'Removed' : l.status,
    deleted: l.deleted,
    expired: l.moveout < todayISO(),
    hidden: l.reportCount >= config.reportHideThreshold,
    imageUrl: l.imageUrl || null,
    imagePos: l.imageUrl && l.imagePos ? { x: l.imagePos.x, y: l.imagePos.y, zoom: l.imagePos.zoom, fit: l.imagePos.fit } : null,
    art: l.art || ART_FOR[l.cat] || 'rug',
    tone: l.tone || 1,
    aiFilled: l.aiFilled,
    createdAt: l.createdAt,
    seller: { id: seller._id, name: seller.name, isSample: Boolean(seller.isSample) },
    mine: Boolean(viewer && String(seller._id) === String(viewer._id)),
    saved: Boolean(viewer && viewer.saved.some((s) => String(s) === String(l._id))),
  };
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Browse and search: hides sold, removed, expired and reported listings, and sellers the viewer blocked.
router.get('/', async (req, res) => {
  const { q = '', cat = 'All', max, conds = '', dist = 'any', pending = 'true', saved = 'false', sort = 'new' } = req.query;
  const filter = {
    deleted: false,
    status: { $in: pending === 'false' ? ['Available'] : ['Available', 'Pending'] },
    moveout: { $gte: todayISO() },
    reportCount: { $lt: config.reportHideThreshold },
  };
  if (CATS.includes(cat)) filter.cat = cat;
  const maxN = Number(max);
  if (max && Number.isFinite(maxN)) filter.price = { $lte: maxN };
  const condList = String(conds).split(',').filter((c) => CONDS.includes(c));
  if (condList.length) filter.cond = { $in: condList };
  if (dist !== 'any' && Number.isFinite(Number(dist))) {
    filter.area = { $in: Object.entries(AREAS).filter(([, d]) => d <= Number(dist)).map(([a]) => a) };
  }
  const words = String(q).toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  if (words.length) {
    // Each word must appear somewhere in the title, description or category. A trailing "s" is
    // dropped so "desks" also finds "desk".
    filter.$and = words.map((w) => {
      const re = new RegExp(escapeRe(w.replace(/s$/, '')), 'i');
      return { $or: [{ title: re }, { desc: re }, { cat: re }] };
    });
  }
  const savedOnly = Boolean(req.user) && saved === 'true';
  if (savedOnly) {
    // Saved items stay in the Saved view after they sell, marked Sold, so they don't just vanish.
    filter._id = { $in: req.user.saved };
    const live = { status: filter.status, moveout: filter.moveout };
    delete filter.status;
    delete filter.moveout;
    filter.$or = [live, { status: 'Sold' }];
  }
  if (req.user) {
    if (req.user.blocked.length) filter.seller = { $nin: req.user.blocked };
  }
  const sorts = { new: { createdAt: -1 }, low: { price: 1 }, high: { price: -1 } };
  let listings = await Listing.find(filter).sort(sorts[sort] || sorts.new).limit(300).populate('seller', 'name isSample');
  if (sort === 'near') listings = listings.sort((a, b) => (AREAS[a.area] ?? 1) - (AREAS[b.area] ?? 1));
  if (savedOnly) listings = listings.sort((a, b) => (a.status === 'Sold') - (b.status === 'Sold'));
  res.json({ listings: listings.map((l) => serializeListing(l, req.user)) });
});

router.get('/mine', requireAuth, async (req, res) => {
  // Listings an admin removed stay here (marked, with the reason) so the seller knows what happened.
  const listings = await Listing.find({ seller: req.user._id, $or: [{ deleted: false }, { removedByAdmin: true }] }).sort({ createdAt: -1 }).populate('seller', 'name isSample');
  const ids = listings.map((l) => l._id);
  const convs = await Conversation.find({ listing: { $in: ids } }, { listing: 1, lastSender: 1, lastMessageAt: 1, sellerReadAt: 1 }).lean();
  res.json({
    listings: listings.map((l) => {
      const mine = convs.filter((c) => String(c.listing) === String(l._id));
      const waiting = mine.filter((c) => String(c.lastSender) !== String(req.user._id));
      return {
        ...serializeListing(l, req.user),
        removedByAdmin: l.removedByAdmin,
        adminReason: l.removedByAdmin ? l.adminReason || '' : '',
        chats: mine.length,
        waiting: waiting.length,
        firstWaitingId: waiting[0]?._id || null,
        unread: mine.filter((c) => c.lastMessageAt > c.sellerReadAt && String(c.lastSender) !== String(req.user._id)).length,
      };
    }),
  });
});

// Saved items that sold since the viewer last dismissed the notice.
router.get('/saved-sold', requireAuth, async (req, res) => {
  const since = req.user.soldNoticesSeenAt || new Date(0);
  const listings = await Listing.find({ _id: { $in: req.user.saved }, status: 'Sold', deleted: false, soldAt: { $gt: since } })
    .sort({ soldAt: -1 }).limit(20).populate('seller', 'name isSample');
  res.json({ listings: listings.map((l) => serializeListing(l, req.user)) });
});

router.post('/saved-sold/seen', requireAuth, async (req, res) => {
  req.user.soldNoticesSeenAt = new Date();
  await req.user.save();
  res.json({ ok: true });
});

router.get('/price-suggestion', async (req, res) => {
  const suggestion = await suggestPrice(req.query.cat, req.query.cond, isId(req.query.exclude) ? req.query.exclude : undefined);
  res.json({ suggestion });
});

router.get('/:id', async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Listing not found.' });
  const l = await Listing.findById(req.params.id).populate('seller', 'name isSample');
  const canManage = l && req.user && (req.user.isAdmin || String(l.seller._id) === String(req.user._id));
  if (!l || ((l.deleted || l.reportCount >= config.reportHideThreshold) && !canManage)) {
    return res.status(404).json({ error: 'This listing is no longer available.' });
  }
  let conversationId = null;
  if (req.user) {
    const c = await Conversation.findOne({ listing: l._id, buyer: req.user._id }, { _id: 1 });
    conversationId = c?._id || null;
  }
  res.json({ listing: serializeListing(l, req.user), conversationId });
});

function validateListing(body, partial = false) {
  const out = {};
  const errors = {};
  const has = (k) => body[k] !== undefined;
  if (!partial || has('title')) {
    out.title = String(body.title || '').trim().slice(0, 70);
    if (!out.title) errors.title = 'Add a title so buyers know what this is.';
  }
  if (!partial || has('desc')) out.desc = String(body.desc || '').trim().slice(0, 2000);
  if (!partial || has('cat')) {
    out.cat = body.cat;
    if (!CATS.includes(out.cat)) errors.cat = 'Choose a category.';
  }
  if (!partial || has('cond')) {
    out.cond = body.cond;
    if (!CONDS.includes(out.cond)) errors.cond = 'Choose a condition.';
  }
  if (!partial || has('price')) {
    out.price = Number(body.price);
    if (body.price === '' || body.price === null || !Number.isInteger(out.price) || out.price < 0 || out.price > 9999) {
      errors.price = 'Enter a whole-dollar price from 0 to 9999. Use 0 for a free item.';
    }
  }
  if (!partial || has('area')) {
    out.area = body.area;
    if (!(out.area in AREAS)) errors.area = 'Choose where buyers pick up.';
  }
  if (!partial || has('moveout')) {
    out.moveout = String(body.moveout || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(out.moveout)) errors.moveout = 'Add your move-out date.';
    else if (out.moveout < todayISO()) errors.moveout = 'This date has already passed. Pick today or later.';
  }
  if (has('imageUrl')) {
    const url = body.imageUrl;
    if (url !== null && !(typeof url === 'string' && /^\/uploads\/[a-f0-9]{32}\.(jpg|jpeg|png|webp|gif)$/.test(url))) {
      errors.imageUrl = 'That photo is not valid. Upload it again.';
    } else out.imageUrl = url || undefined;
  }
  if (has('imagePos')) {
    const p = body.imagePos;
    const inRange = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
    if (p === null) out.imagePos = undefined;
    else if (p && typeof p === 'object' && inRange(p.x, 0, 100) && inRange(p.y, 0, 100) && inRange(p.zoom, 1, 3)) {
      out.imagePos = { x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, zoom: Math.round(p.zoom * 100) / 100, fit: Boolean(p.fit) };
    } else errors.imagePos = 'That photo position is not valid. Reset it and try again.';
  }
  if (has('aiFilled')) out.aiFilled = Boolean(body.aiFilled);
  if (has('status')) {
    out.status = body.status;
    if (!STATUSES.includes(out.status)) errors.status = 'Unknown status.';
  }
  return { out, errors };
}

router.post('/', requireVerified, async (req, res) => {
  const { out, errors } = validateListing(req.body);
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Check the highlighted fields.', fields: errors });
  const l = await Listing.create({ ...out, seller: req.user._id, art: ART_FOR[out.cat], tone: 2 });
  await l.populate('seller', 'name isSample');
  res.status(201).json({ listing: serializeListing(l, req.user) });
});

async function loadOwned(req, res) {
  if (!isId(req.params.id)) { res.status(404).json({ error: 'Listing not found.' }); return null; }
  const l = await Listing.findById(req.params.id);
  if (!l || l.deleted) { res.status(404).json({ error: 'Listing not found.' }); return null; }
  if (String(l.seller) !== String(req.user._id)) { res.status(403).json({ error: 'Only the seller can change this listing.' }); return null; }
  return l;
}

router.patch('/:id', requireVerified, async (req, res) => {
  const l = await loadOwned(req, res);
  if (!l) return;
  const { out, errors } = validateListing(req.body, true);
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Check the highlighted fields.', fields: errors });
  if (out.cat) out.art = ART_FOR[out.cat];
  if (out.status === 'Sold' && l.status !== 'Sold') out.soldAt = new Date();
  if (out.status && out.status !== 'Sold') out.soldAt = undefined;
  Object.assign(l, out);
  await l.save();
  await l.populate('seller', 'name isSample');
  res.json({ listing: serializeListing(l, req.user) });
});

// Soft delete: buyers with open chats still see the history and a "removed" notice.
router.delete('/:id', requireVerified, async (req, res) => {
  const l = await loadOwned(req, res);
  if (!l) return;
  l.deleted = true;
  await l.save();
  res.json({ ok: true });
});

router.post('/:id/save', requireAuth, async (req, res) => {
  if (!isId(req.params.id) || !(await Listing.exists({ _id: req.params.id }))) return res.status(404).json({ error: 'Listing not found.' });
  const has = req.user.saved.some((s) => String(s) === req.params.id);
  if (has) req.user.saved.pull(req.params.id);
  else req.user.saved.push(req.params.id);
  await req.user.save();
  res.json({ saved: !has });
});

export default router;
