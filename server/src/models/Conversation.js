import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  lastMessageAt: { type: Date, default: Date.now },
  lastSender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lastText: String,
  buyerReadAt: { type: Date, default: () => new Date(0) },
  sellerReadAt: { type: Date, default: () => new Date(0) },
}, { timestamps: true });

conversationSchema.index({ listing: 1, buyer: 1 }, { unique: true });

export const Conversation = mongoose.model('Conversation', conversationSchema);
