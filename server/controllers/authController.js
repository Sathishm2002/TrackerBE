const crypto = require('crypto');
const User = require('../models/User');
const { signToken } = require('../utils/token');

function formatUserResponse(user, role = 'owner') {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role,
    createdAt: user.createdAt,
  };
}

async function createUniquePartnerCode() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = `HC-${crypto.randomInt(100000, 1000000)}`;
    const exists = await User.exists({ partnerCode: code });
    if (!exists) return code;
  }
  throw new Error('Could not generate a unique partner code, please try again');
}

// POST /api/auth/register
const register = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'name, email, and password are required' });
  }

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  const user = await User.create({ name, email, password });
  const token = signToken({ id: user._id.toString(), role: 'owner' });

  return res.status(201).json({
    token,
    user: formatUserResponse(user, 'owner'),
  });
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'email and password are required' });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !user.comparePassword(password)) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const token = signToken({ id: user._id.toString(), role: 'owner' });

  return res.json({
    token,
    user: formatUserResponse(user, 'owner'),
  });
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ user: formatUserResponse(req.user, req.role || 'owner') });
};

// GET /api/auth/partner-code
const getPartnerCode = async (req, res) => {
  res.json({
    partnerCode: req.user.partnerCode || null,
    partnerCodeCreatedAt: req.user.partnerCodeCreatedAt || null,
  });
};

// POST /api/auth/partner-code
const generatePartnerCode = async (req, res) => {
  const code = await createUniquePartnerCode();
  const createdAt = new Date();

  req.user.partnerCode = code;
  req.user.partnerCodeCreatedAt = createdAt;
  await req.user.save();

  res.json({
    partnerCode: code,
    partnerCodeCreatedAt: createdAt,
  });
};

// DELETE /api/auth/partner-code
const revokePartnerCode = async (req, res) => {
  req.user.partnerCode = undefined;
  req.user.partnerCodeCreatedAt = null;
  await req.user.save();

  res.json({ message: 'Partner access revoked' });
};

// POST /api/auth/partner-login
const partnerLogin = async (req, res) => {
  const rawCode = req.body.partnerCode;
  if (!rawCode || typeof rawCode !== 'string') {
    return res.status(400).json({ message: 'partnerCode is required' });
  }

  const normalizedCode = rawCode.trim().toUpperCase();
  const user = await User.findOne({ partnerCode: normalizedCode }).select('+partnerCode');

  if (!user || !user.partnerCodeCreatedAt) {
    return res.status(401).json({ message: 'Invalid partner code' });
  }

  const token = signToken({
    id: user._id.toString(),
    role: 'partner',
    partnerVersion: user.partnerCodeCreatedAt.getTime(),
  });

  return res.json({
    token,
    user: formatUserResponse(user, 'partner'),
  });
};

module.exports = {
  register,
  login,
  getMe,
  getPartnerCode,
  generatePartnerCode,
  revokePartnerCode,
  partnerLogin,
};
