const CycleSettings = require('../models/CycleSettings');

// GET /api/settings
const getSettings = async (req, res) => {
  let settings = await CycleSettings.findOne();
  if (!settings) {
    settings = await CycleSettings.create({});
  }
  res.json(settings);
};

// PUT /api/settings
const updateSettings = async (req, res) => {
  const { defaultCycleLength, defaultPeriodLength, lutealPhaseLength } = req.body;

  let settings = await CycleSettings.findOne();
  if (!settings) {
    settings = new CycleSettings();
  }

  if (defaultCycleLength !== undefined) settings.defaultCycleLength = defaultCycleLength;
  if (defaultPeriodLength !== undefined) settings.defaultPeriodLength = defaultPeriodLength;
  if (lutealPhaseLength !== undefined) settings.lutealPhaseLength = lutealPhaseLength;

  await settings.save();
  res.json(settings);
};

module.exports = {
  getSettings,
  updateSettings,
};

