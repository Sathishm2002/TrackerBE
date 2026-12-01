const mongoose = require('mongoose');

const cycleSettingsSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    defaultCycleLength: {
      type: Number,
      default: 28,
      min: 18,
      max: 60,
    },
    defaultPeriodLength: {
      type: Number,
      default: 5,
      min: 1,
      max: 15,
    },
    lutealPhaseLength: {
      type: Number,
      default: 14,
      min: 10,
      max: 18,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('CycleSettings', cycleSettingsSchema);

