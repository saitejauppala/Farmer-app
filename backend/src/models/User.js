const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const { ALL_ROLES } = require('../constants/roles');
const { USER_UID_REGEX } = require('../utils/userUid');

const UserSchema = new mongoose.Schema(
  {
    userUid: {
      type: String,
      trim: true,
      uppercase: true,
      match: USER_UID_REGEX,
      maxlength: 16,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 180,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },
    role: {
      type: String,
      enum: ALL_ROLES,
      required: true,
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

UserSchema.index(
  { userUid: 1 },
  {
    unique: true,
    partialFilterExpression: { userUid: { $type: 'string' } },
  }
);

UserSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) {
    return next();
  }

  this.password = await bcrypt.hash(this.password, 12);
  return next();
});

UserSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
