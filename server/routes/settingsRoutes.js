const express = require('express');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { protect, requireOwner } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getSettings).put(requireOwner, updateSettings);

module.exports = router;
