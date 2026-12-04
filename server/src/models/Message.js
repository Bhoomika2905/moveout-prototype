import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  text: { type: String, required: true, trim: true, maxlength: 2000 },
  aiDrafted: { type: Boolean, default: false }, // the sender started from an AI (Gemini) draft
}, { timestamps: true });

export const Message = mongoose.model('Message', messageSchema);
