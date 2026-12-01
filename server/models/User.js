const crypto = require('crypto');
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    partnerCode: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
      default: undefined,
    },
    partnerCodeCreatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(this.password, salt, 64).toString('hex');
  this.password = `${salt}:${hash}`;
});

userSchema.methods.comparePassword = function (candidatePassword) {
  if (!this.password || !candidatePassword) return false;
  const [salt, storedHash] = this.password.split(':');
  if (!salt || !storedHash) return false;

  const candidateHash = crypto.scryptSync(candidatePassword, salt, 64);
  const storedBuffer = Buffer.from(storedHash, 'hex');
  if (candidateHash.length !== storedBuffer.length) return false;

  return crypto.timingSafeEqual(candidateHash, storedBuffer);
};

module.exports = mongoose.model('User', userSchema);

