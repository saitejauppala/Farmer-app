const mongoose = require('mongoose');

const { TEAM_UID_REGEX } = require('../utils/teamUid');

const defaultWeights = {
  Developer: 25,
  Strategist: 25,
  Analyzer: 25,
  Presenter: 25,
};

const TeamSchema = new mongoose.Schema(
  {
    teamUid: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      match: TEAM_UID_REGEX,
      maxlength: 16,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    projectTitle: {
      type: String,
      default: null,
      trim: true,
      maxlength: 200,
    },
    startDate: {
      type: Date,
      default: null,
    },
    targetDate: {
      type: Date,
      default: null,
    },
    isProjectAssigned: {
      type: Boolean,
      default: false,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    roleAssignments: {
      Developer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      Strategist: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      Analyzer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      Presenter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
    },
    roleWeights: {
      Developer: { type: Number, default: defaultWeights.Developer, min: 0, max: 100 },
      Strategist: { type: Number, default: defaultWeights.Strategist, min: 0, max: 100 },
      Analyzer: { type: Number, default: defaultWeights.Analyzer, min: 0, max: 100 },
      Presenter: { type: Number, default: defaultWeights.Presenter, min: 0, max: 100 },
    },
  },
  {
    timestamps: true,
  }
);

TeamSchema.index({ name: 1, projectTitle: 1 }, { unique: true, sparse: true });
TeamSchema.index(
  { teamUid: 1 },
  {
    unique: true,
    partialFilterExpression: { teamUid: { $type: 'string' } },
  }
);

module.exports = mongoose.model('Team', TeamSchema);
