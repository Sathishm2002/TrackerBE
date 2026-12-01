const CycleSettings = require('../models/CycleSettings');

// GET /api/settings
const getSettings = async (req, res) => {
  const userId = req.user._id;
  let settings = await CycleSettings.findOne({ user: userId });
  if (!settings) {
    settings = await CycleSettings.create({ user: userId });
  }
  res.json(settings);
};

// PUT /api/settings
const updateSettings = async (req, res) => {
  const { defaultCycleLength, defaultPeriodLength, lutealPhaseLength } = req.body;
  const userId = req.user._id;

  let settings = await CycleSettings.findOne({ user: userId });
  if (!settings) {
    settings = new CycleSettings({ user: userId });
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
