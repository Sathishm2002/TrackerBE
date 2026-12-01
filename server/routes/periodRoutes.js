const express = require('express');
const {
  getDashboardSummary,
  getCalendarMonth,
  getPeriods,
  getPeriodById,
  createPeriod,
  updatePeriod,
  deletePeriod,
} = require('../controllers/periodController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/summary', getDashboardSummary);
router.get('/calendar', getCalendarMonth);

router.route('/').get(getPeriods).post(createPeriod);
router.route('/:id').get(getPeriodById).put(updatePeriod).delete(deletePeriod);

module.exports = router;
