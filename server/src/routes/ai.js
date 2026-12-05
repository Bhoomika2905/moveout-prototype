import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import { aiEnabled, AIError, listingFromPhoto, draftReply } from '../lib/ai.js';
import { Photo, PHOTO_NAME } from '../models/Photo.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { requireVerified } from '../middleware/auth.js';
import { config } from '../config.js';

const router = Router();

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, Boolean(EXT[file.mimetype])),
});

function sendAIError(res, err) {
  if (err instanceof AIError) return res.status(err.status).json({ error: err.message, code: 'AI_FAILED' });
  console.error('[ai] unexpected error', err);
  return res.status(500).json({ error: 'AI is not available right now. Fill in the details by hand.', code: 'AI_FAILED' });
}

router.get('/status', (req, res) => res.json({ enabled: aiEnabled }));


// Stores one listing photo in the database. Returns its public URL.
export const uploadRouter = Router();
uploadRouter.post('/', requireVerified, (req, res) => {
  upload.single('photo')(req, res, async (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'That photo is over 10 MB. Choose a smaller one.' });
    if (err) return res.status(400).json({ error: "We couldn't save that photo. Try a different file." });
    if (!req.file) return res.status(400).json({ error: 'Choose a JPG, PNG, WebP or GIF photo.' });
    // The browser-supplied type can't be trusted: check the file's first bytes too.
    const mime = sniffImage(req.file.buffer);
    if (!mime) return res.status(400).json({ error: "That file isn't a photo we can read. Choose a JPG, PNG, WebP or GIF." });
    try {
      const name = crypto.randomBytes(16).toString('hex') + EXT[mime];
      await Photo.create({ name, mime, data: req.file.buffer, owner: req.user._id });
      res.status(201).json({ url: `/uploads/${name}` });
    } catch (e) {
      console.error('[upload] could not save photo', e.message);
      res.status(500).json({ error: "We couldn't save that photo. Try again." });
    }
  });
});

// Returns the real image type from the file's first bytes, or null if it isn't an image we accept.
function sniffImage(buf) {
  const hex = buf.subarray(0, 12).toString('hex');
  if (hex.startsWith('ffd8ff')) return 'image/jpeg';
  if (hex.startsWith('89504e47')) return 'image/png';
  if (hex.startsWith('47494638')) return 'image/gif';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

// Serves a stored photo. Names are random and never reused, so browsers may cache them for good.
export const photoRouter = Router();
photoRouter.get('/:name', async (req, res, next) => {
  if (!PHOTO_NAME.test(req.params.name)) return res.status(404).end();
  try {
    const photo = await Photo.findOne({ name: req.params.name }, 'mime data').lean();
    if (!photo) return res.status(404).end();
    res.set({ 'Content-Type': photo.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    res.send(photo.data.buffer ? Buffer.from(photo.data.buffer) : photo.data);
  } catch (e) { next(e); }
});

// Fill in a listing from a photo already uploaded with POST /api/uploads.
router.post('/listing-from-photo', requireVerified, async (req, res) => {
  const url = String(req.body.imageUrl || '');
  const name = url.startsWith('/uploads/') ? url.slice('/uploads/'.length) : '';
  const photo = PHOTO_NAME.test(name) ? await Photo.findOne({ name }, 'mime data').lean() : null;
  if (!photo) return res.status(400).json({ error: 'Upload a photo first.' });
  try {
    const fields = await listingFromPhoto(Buffer.from(photo.data.buffer ?? photo.data), photo.mime);
    res.json({ fields });
  } catch (err) {
    sendAIError(res, err);
  }
});

// Draft the seller's next reply in a conversation. Nothing is sent until the seller presses Send.
router.post('/draft-reply', requireVerified, async (req, res) => {
  if (!mongoose.isValidObjectId(req.body.conversationId)) return res.status(404).json({ error: 'Conversation not found.' });
  const conv = await Conversation.findById(req.body.conversationId).populate('listing').populate('buyer', 'name').populate('seller', 'name');
  if (!conv || String(conv.seller._id) !== String(req.user._id)) return res.status(404).json({ error: 'Conversation not found.' });
  if (!conv.listing || conv.listing.deleted) return res.status(409).json({ error: 'This listing was removed, so there is nothing to draft.' });
  if (conv.listing.reportCount >= config.reportHideThreshold) return res.status(409).json({ error: 'This listing is hidden while reports are reviewed. Reply drafts are paused.' });
  const msgs = await Message.find({ conversation: conv._id }).sort({ createdAt: -1 }).limit(20);
  try {
    const draft = await draftReply({
      listing: conv.listing,
      sellerName: conv.seller.name,
      buyerName: conv.buyer.name,
      messages: msgs.reverse().map((m) => ({ text: m.text, fromSeller: String(m.sender) === String(conv.seller._id) })),
    });
    res.json({ draft });
  } catch (err) {
    sendAIError(res, err);
  }
});

export default router;
