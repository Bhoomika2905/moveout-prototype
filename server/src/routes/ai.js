import path from 'node:path';
import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import { aiEnabled, AIError, listingFromPhoto, draftReply } from '../lib/ai.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { requireVerified } from '../middleware/auth.js';
import fs from 'node:fs/promises';
import { UPLOAD_DIR } from '../paths.js';

const router = Router();

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, Boolean(EXT[file.mimetype])),
});

function sendAIError(res, err) {
  if (err instanceof AIError) return res.status(err.status).json({ error: err.message, code: 'AI_FAILED' });
  console.error('[ai] unexpected error', err);
  return res.status(500).json({ error: 'AI is not available right now. Fill in the details by hand.', code: 'AI_FAILED' });
}

router.get('/status', (req, res) => res.json({ enabled: aiEnabled }));


// Stores one listing photo on our own server. Returns its public URL.
export const uploadRouter = Router();
uploadRouter.post('/', requireVerified, (req, res) => {
  upload.single('photo')(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'That photo is over 10 MB. Choose a smaller one.' });
    if (err) return res.status(400).json({ error: "We couldn't save that photo. Try a different file." });
    if (!req.file) return res.status(400).json({ error: 'Choose a JPG, PNG, WebP or GIF photo.' });
    // The browser-supplied type can't be trusted: check the file's first bytes too.
    looksLikeImage(req.file.path).then((ok) => {
      if (!ok) {
        fs.unlink(req.file.path).catch(() => {});
        return res.status(400).json({ error: "That file isn't a photo we can read. Choose a JPG, PNG, WebP or GIF." });
      }
      res.status(201).json({ url: `/uploads/${req.file.filename}` });
    }, () => res.status(500).json({ error: "We couldn't save that photo. Try again." }));
  });
});

async function looksLikeImage(file) {
  const fh = await fs.open(file, 'r');
  try {
    const { buffer } = await fh.read(Buffer.alloc(12), 0, 12, 0);
    const hex = buffer.toString('hex');
    return hex.startsWith('ffd8ff') || hex.startsWith('89504e47') || hex.startsWith('47494638')
      || (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP');
  } finally {
    await fh.close();
  }
}
/*REMOVE.json({ url: `/uploads/${req.file.filename}` });
  });
});

// Fill in a listing from a photo already uploaded with POST /api/uploads.
router.post('/listing-from-photo', requireVerified, async (req, res) => {
  const url = String(req.body.imageUrl || '');
  const m = url.match(/^\/uploads\/([a-f0-9]{32}\.(jpg|jpeg|png|webp|gif))$/);
  if (!m) return res.status(400).json({ error: 'Upload a photo first.' });
  try {
    const fields = await listingFromPhoto(path.join(UPLOAD_DIR, m[1]), path.extname(m[1]));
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
