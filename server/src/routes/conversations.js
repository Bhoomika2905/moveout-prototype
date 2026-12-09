import { Router } from 'express';
import mongoose from 'mongoose';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { Listing } from '../models/Listing.js';
import { User } from '../models/User.js';
import { config } from '../config.js';
import { todayISO } from '../lib/constants.js';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { serializeListing } from './listings.js';

const router = Router();
const isId = (v) => mongoose.isValidObjectId(v);
const same = (a, b) => String(a?._id ?? a) === String(b?._id ?? b);

const SCAM_PATTERNS = [
  /\b(zelle|venmo|cash ?app|paypal|western union|gift ?cards?|crypto|bitcoin)\b/i,
  /\b(verification|verify|confirmation)\s+code\b/i,
  /https?:\/\/(?!([a-z0-9-]+\.)*illinois\.edu)/i,
];
const looksSuspicious = (text) => SCAM_PATTERNS.some((re) => re.test(text));

function summarize(c, me) {
  const role = same(c.seller, me) ? 'selling' : 'buying';
  const other = role === 'selling' ? c.buyer : c.seller;
  const readAt = role === 'selling' ? c.sellerReadAt : c.buyerReadAt;
  const fromOther = c.lastSender && !same(c.lastSender, me);
  return {
    id: c._id,
    role,
    listing: c.listing ? serializeListing(c.listing, me) : null,
    with: { id: other._id, name: other.name, isSample: Boolean(other.isSample) },
    lastText: c.lastText,
    lastFromMe: Boolean(c.lastSender && same(c.lastSender, me)),
    lastMessageAt: c.lastMessageAt,
    unread: Boolean(fromOther && c.lastMessageAt > readAt),
    // Hours the other person has been waiting for my reply.
    waitingHours: fromOther ? Math.floor((Date.now() - c.lastMessageAt) / 3600000) : 0,
    blocked: me.blocked.some((b) => same(b, other)),
  };
}

const populateConv = (q) => q
  .populate({ path: 'listing', populate: { path: 'seller', select: 'name isSample' } })
  .populate('buyer', 'name isSample')
  .populate('seller', 'name isSample');

router.get('/', requireAuth, async (req, res) => {
  const convs = await populateConv(Conversation.find({ $or: [{ buyer: req.user._id }, { seller: req.user._id }] }).sort({ lastMessageAt: -1 }).limit(200));
  res.json({ conversations: convs.map((c) => summarize(c, req.user)) });
});

// Cheap poll for the nav badge.
router.get('/unread-count', requireAuth, async (req, res) => {
  const convs = await Conversation.find({ $or: [{ buyer: req.user._id }, { seller: req.user._id }] }, { buyer: 1, seller: 1, lastSender: 1, lastMessageAt: 1, buyerReadAt: 1, sellerReadAt: 1 }).lean();
  const count = convs.filter((c) => {
    const readAt = same(c.seller, req.user) ? c.sellerReadAt : c.buyerReadAt;
    return c.lastSender && !same(c.lastSender, req.user) && c.lastMessageAt > readAt;
  }).length;
  res.json({ count });
});

async function checkCanSend(req, res, otherId) {
  const other = await User.findById(otherId, { blocked: 1, isSample: 1 });
  if (req.user.blocked.some((b) => same(b, otherId))) {
    res.status(403).json({ error: 'You blocked this person. Unblock them to send a message.' });
    return false;
  }
  if (other?.blocked.some((b) => same(b, req.user))) {
    res.status(403).json({ error: "This person isn't accepting messages from you." });
    return false;
  }
  // New accounts get a daily cap to slow spam.
  const ageDays = (Date.now() - req.user.createdAt) / 864e5;
  if (ageDays < 7) {
    const sent = await Message.countDocuments({ sender: req.user._id, createdAt: { $gte: new Date(Date.now() - 864e5) } });
    if (sent >= config.newAccountDailyMessageLimit) {
      res.status(429).json({ error: `New accounts can send ${config.newAccountDailyMessageLimit} messages a day. Try again tomorrow.` });
      return false;
    }
  }
  return true;
}

function cleanText(t) {
  return String(t || '').trim().slice(0, 2000);
}

async function addMessage(conv, sender, text, aiDrafted) {
  const msg = await Message.create({ conversation: conv._id, sender: sender._id, text, aiDrafted: Boolean(aiDrafted) });
  conv.lastMessageAt = msg.createdAt;
  conv.lastSender = sender._id;
  conv.lastText = text.slice(0, 200);
  if (same(conv.seller, sender)) conv.sellerReadAt = msg.createdAt;
  else conv.buyerReadAt = msg.createdAt;
  await conv.save();
  return msg;
}

const serializeMessage = (m, me) => ({
  id: m._id, text: m.text, fromMe: same(m.sender, me), aiDrafted: m.aiDrafted, createdAt: m.createdAt,
  suspicious: !same(m.sender, me) && looksSuspicious(m.text),
});

// A buyer's first message about a listing starts (or reuses) the conversation.
router.post('/', requireVerified, async (req, res) => {
  const text = cleanText(req.body.text);
  if (!text) return res.status(400).json({ error: 'Write a message first.' });
  if (!isId(req.body.listingId)) return res.status(404).json({ error: 'Listing not found.' });
  const listing = await Listing.findById(req.body.listingId);
  if (!listing || listing.deleted) return res.status(404).json({ error: 'This listing was removed by the seller.' });
  if (listing.reportCount >= config.reportHideThreshold) return res.status(409).json({ error: 'This listing is hidden while reports are reviewed. Messaging is paused.' });
  if (listing.status === 'Sold') return res.status(409).json({ error: 'This item has already been sold.' });
  if (listing.moveout < todayISO()) return res.status(409).json({ error: "The seller's move-out date has passed. You can't start a new inquiry about this item." });
  if (same(listing.seller, req.user)) return res.status(400).json({ error: "You can't message yourself about your own listing." });
  if (!(await checkCanSend(req, res, listing.seller))) return;
  let conv = await Conversation.findOne({ listing: listing._id, buyer: req.user._id });
  if (!conv) conv = await Conversation.create({ listing: listing._id, buyer: req.user._id, seller: listing.seller });
  await addMessage(conv, req.user, text, false);
  res.status(201).json({ conversationId: conv._id });
});

async function loadConv(req, res) {
  if (!isId(req.params.id)) { res.status(404).json({ error: 'Conversation not found.' }); return null; }
  const conv = await populateConv(Conversation.findById(req.params.id));
  if (!conv || !(same(conv.buyer, req.user) || same(conv.seller, req.user))) {
    res.status(404).json({ error: 'Conversation not found.' });
    return null;
  }
  return conv;
}

router.get('/:id', requireAuth, async (req, res) => {
  const conv = await loadConv(req, res);
  if (!conv) return;
  // Fetch the newest window first, then display it in chronological order. The ID breaks ties
  // between messages sent in the same millisecond. One extra row tells the client about older history.
  const recent = await Message.find({ conversation: conv._id }).sort({ createdAt: -1, _id: -1 }).limit(501);
  const msgs = recent.slice(0, 500).reverse();
  // Mark as read; report when the other person last read, for "Seen" receipts.
  const iAmSeller = same(conv.seller, req.user);
  const otherReadAt = iAmSeller ? conv.buyerReadAt : conv.sellerReadAt;
  await Conversation.updateOne({ _id: conv._id }, { [iAmSeller ? 'sellerReadAt' : 'buyerReadAt']: new Date() });
  res.json({
    conversation: summarize(conv, req.user),
    messages: msgs.map((m) => serializeMessage(m, req.user)),
    hasOlderMessages: recent.length > 500,
    otherReadAt,
  });
});

router.post('/:id/messages', requireVerified, async (req, res) => {
  const conv = await loadConv(req, res);
  if (!conv) return;
  const text = cleanText(req.body.text);
  if (!text) return res.status(400).json({ error: 'Write a message first.' });
  if (!conv.listing || conv.listing.deleted) return res.status(409).json({ error: 'This item was removed by the seller. The chat stays here for your records.' });
  if (conv.listing.reportCount >= config.reportHideThreshold) return res.status(409).json({ error: 'This listing is hidden while reports are reviewed. Messaging is paused; your chat history stays readable.' });
  const otherId = same(conv.seller, req.user) ? conv.buyer._id : conv.seller._id;
  if (!(await checkCanSend(req, res, otherId))) return;
  const msg = await addMessage(conv, req.user, text, req.body.aiDrafted);
  res.status(201).json({ message: serializeMessage(msg, req.user) });
});

export default router;
