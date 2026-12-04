import mongoose from 'mongoose';
import { config } from '../config.js';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  saved: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Listing' }],
  blocked: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  soldNoticesSeenAt: Date, // saved items sold after this time are shown as a notice on Browse
  isSample: { type: Boolean, default: false }, // seeded sample sellers; they cannot log in
}, { timestamps: true });

userSchema.methods.toPublic = function toPublic() {
  return { id: this._id, name: this.name, isSample: this.isSample };
};

// Admins are the accounts listed in ADMIN_EMAILS, so access is granted in one place and never by the app itself.
userSchema.virtual('isAdmin').get(function isAdmin() {
  return config.adminEmails.includes(this.email);
});

userSchema.methods.toSelf = function toSelf() {
  return {
    id: this._id, name: this.name, email: this.email,
    saved: this.saved, blocked: this.blocked, createdAt: this.createdAt, isAdmin: this.isAdmin,
  };
};

export const User = mongoose.model('User', userSchema);
