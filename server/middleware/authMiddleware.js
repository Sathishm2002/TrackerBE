const User = require('../models/User');
const { verifyToken } = require('../utils/token');

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized, token missing' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select('+partnerCode');
    if (!user) {
      return res.status(401).json({ message: 'Not authorized, user not found' });
    }

    if (decoded.role === 'partner') {
      const currentVersion = user.partnerCodeCreatedAt
        ? user.partnerCodeCreatedAt.getTime()
        : null;
      if (!user.partnerCode || !currentVersion || decoded.partnerVersion !== currentVersion) {
        return res.status(401).json({ message: 'Partner access has been revoked' });
      }
      req.role = 'partner';
    } else {
      req.role = 'owner';
    }

    req.user = user;
    req.ownerId = user._id;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized, invalid or expired token' });
  }
};

const requireOwner = (req, res, next) => {
  if (req.role === 'partner') {
    return res.status(403).json({ message: 'Partner access is read-only' });
  }
  return next();
};

module.exports = { protect, requireOwner };
