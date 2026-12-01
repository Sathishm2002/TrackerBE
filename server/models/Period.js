const mongoose = require('mongoose');

const periodSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      validate: {
        validator(value) {
          if (!value || !this.startDate) return true;
          return value >= this.startDate;
        },
        message: 'End date must be on or after start date',
      },
    },
    periodLength: {
      type: Number,
      min: 1,
      max: 15,
    },
    flowIntensity: {
      type: String,
      enum: ['light', 'medium', 'heavy'],
      default: 'medium',
    },
    symptoms: {
      type: [String],
      default: [],
    },
    mood: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

periodSchema.index({ user: 1, startDate: -1 });

periodSchema.pre('save', async function () {
  if (this.startDate && this.endDate) {
    const start = new Date(this.startDate);
    const end = new Date(this.endDate);
    start.setUTCHours(0, 0, 0, 0);
    end.setUTCHours(0, 0, 0, 0);
    const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
    this.periodLength = Math.max(1, diffDays);
  }
});

module.exports = mongoose.model('Period', periodSchema);

