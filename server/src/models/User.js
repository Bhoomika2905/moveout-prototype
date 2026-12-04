import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  verified: { type: Boolean, default: false },
  verifyTokenHash: { type: String, index: true },
  verifyExpires: Date,
  saved: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Listing' }],
  blocked: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isSample: { type: Boolean, default: false }, // seeded sample sellers; they cannot log in
}, { timestamps: true });

userSchema.methods.toPublic = function toPublic() {
  return { id: this._id, name: this.name, isSample: this.isSample, verified: this.verified };
};

userSchema.methods.toSelf = function toSelf() {
  return {
    id: this._id, name: this.name, email: this.email, verified: this.verified,
    saved: this.saved, blocked: this.blocked, createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
