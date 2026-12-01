const Period = require('../models/Period');
const CycleSettings = require('../models/CycleSettings');
const {
  computeCycleStats,
  attachCycleLengths,
  buildCalendarMonth,
} = require('../utils/cycleCalculations');

async function getOrCreateSettings(userId) {
  let settings = await CycleSettings.findOne({ user: userId });
  if (!settings) {
    settings = await CycleSettings.create({ user: userId });
  }
  return settings;
}

// GET /api/periods/summary
const getDashboardSummary = async (req, res) => {
  const userId = req.user._id;
  const [periods, settings] = await Promise.all([
    Period.find({ user: userId }).sort({ startDate: -1 }),
    getOrCreateSettings(userId),
  ]);

  const stats = computeCycleStats(periods, settings);
  const recentPeriods = attachCycleLengths(periods, settings.defaultPeriodLength).slice(0, 5);

  res.json({
    summary: stats,
    recentPeriods,
    settings,
  });
};

// GET /api/periods/calendar?year=2026&month=11
const getCalendarMonth = async (req, res) => {
  const now = new Date();
  const year = req.query.year ? Number(req.query.year) : now.getUTCFullYear();
  const month = req.query.month ? Number(req.query.month) : now.getUTCMonth() + 1;

  if (!Number.isInteger(year) || year < 1970 || year > 2100) {
    return res.status(400).json({ message: 'Invalid year parameter' });
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return res.status(400).json({ message: 'Invalid month parameter (expected 1-12)' });
  }

  const userId = req.user._id;
  const [periods, settings] = await Promise.all([
    Period.find({ user: userId }).sort({ startDate: -1 }),
    getOrCreateSettings(userId),
  ]);

  const calendar = buildCalendarMonth(periods, settings, year, month);
  return res.json(calendar);
};

// GET /api/periods
const getPeriods = async (req, res) => {
  const userId = req.user._id;
  const [periods, settings] = await Promise.all([
    Period.find({ user: userId }).sort({ startDate: -1 }),
    getOrCreateSettings(userId),
  ]);

  const enriched = attachCycleLengths(periods, settings.defaultPeriodLength);
  res.json(enriched);
};

// GET /api/periods/:id
const getPeriodById = async (req, res) => {
  const period = await Period.findOne({ _id: req.params.id, user: req.user._id });
  if (!period) {
    return res.status(404).json({ message: 'Period log not found' });
  }
  return res.json(period);
};

// POST /api/periods
const createPeriod = async (req, res) => {
  const { startDate, endDate, periodLength, flowIntensity, symptoms, mood, notes } = req.body;

  if (!startDate) {
    return res.status(400).json({ message: 'startDate is required' });
  }

  const period = await Period.create({
    user: req.user._id,
    startDate,
    endDate: endDate || undefined,
    periodLength,
    flowIntensity,
    symptoms,
    mood,
    notes,
  });

  return res.status(201).json(period);
};

// PUT /api/periods/:id
const updatePeriod = async (req, res) => {
  const period = await Period.findOne({ _id: req.params.id, user: req.user._id });
  if (!period) {
    return res.status(404).json({ message: 'Period log not found' });
  }

  const allowedFields = [
    'startDate',
    'endDate',
    'periodLength',
    'flowIntensity',
    'symptoms',
    'mood',
    'notes',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      period[field] = req.body[field];
    }
  }

  await period.save();
  return res.json(period);
};

// DELETE /api/periods/:id
const deletePeriod = async (req, res) => {
  const period = await Period.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!period) {
    return res.status(404).json({ message: 'Period log not found' });
  }

  return res.json({ message: 'Period log deleted', id: req.params.id });
};

module.exports = {
  getDashboardSummary,
  getCalendarMonth,
  getPeriods,
  getPeriodById,
  createPeriod,
  updatePeriod,
  deletePeriod,
};
