const express = require('express');
const {
  register,
  login,
  getMe,
  getPartnerCode,
  generatePartnerCode,
  revokePartnerCode,
  partnerLogin,
} = require('../controllers/authController');
const { protect, requireOwner } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/partner-login', partnerLogin);

router.get('/me', protect, getMe);
router
  .route('/partner-code')
  .get(protect, requireOwner, getPartnerCode)
  .post(protect, requireOwner, generatePartnerCode)
  .delete(protect, requireOwner, revokePartnerCode);

module.exports = router;
