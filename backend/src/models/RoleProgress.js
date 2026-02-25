const mongoose = require('mongoose');

const { TEAM_ROLES } = require('../constants/roles');

const RoleProgressSchema = new mongoose.Schema(
  {
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: TEAM_ROLES,
      required: true,
    },
    percentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    hoursSpent: {
      type: Number,
      required: true,
      min: 0,
      max: 24,
    },
    notes: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    insights: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: null,
    },
    entryDate: {
      type: Date,
      required: true,
      index: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

RoleProgressSchema.pre('validate', function normalizeEntryDate(next) {
  if (this.entryDate) {
    const d = new Date(this.entryDate);
    d.setHours(0, 0, 0, 0);
    this.entryDate = d;
  }
  next();
});

RoleProgressSchema.index(
  { userId: 1, entryDate: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false },
  }
);

module.exports = mongoose.model('RoleProgress', RoleProgressSchema);
