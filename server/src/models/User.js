import mongoose from 'mongoose';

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

userSchema.methods.toSelf = function toSelf() {
  return {
    id: this._id, name: this.name, email: this.email,
    saved: this.saved, blocked: this.blocked, createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
