const jwt = require('jsonwebtoken');

const User = require('../models/User');
const Team = require('../models/Team');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const AuditService = require('../services/audit.service');
const { createUserUidCandidate } = require('../utils/userUid');

const signToken = (user) =>
  jwt.sign(
    {
      sub: user._id,
      role: user.role,
      teamId: user.teamId,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );

const resolveUserTeamUid = async (user) => {
  if (!user.teamId) {
    return null;
  }

  const team = await Team.findById(user.teamId).select('teamUid').lean();
  return team?.teamUid || null;
};

const sanitizeUser = async (user) => ({
  id: user._id,
  userUid: user.userUid,
  name: user.name,
  email: user.email,
  role: user.role,
  teamId: user.teamId,
  teamUid: await resolveUserTeamUid(user),
  createdAt: user.createdAt,
});

const mustCollaborate = (user) => user.role !== 'Admin' && !user.teamId;

const generateUniqueUserUid = async () => {
  for (let attempts = 0; attempts < 25; attempts += 1) {
    const candidate = createUserUidCandidate();
    // eslint-disable-next-line no-await-in-loop
    const existing = await User.findOne({ userUid: candidate }).select('_id').lean();
    if (!existing) {
      return candidate;
    }
  }

  throw new ApiError(500, 'Unable to generate unique user UID');
};

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'Email is already registered');
  }

  const userUid = await generateUniqueUserUid();

  const user = await User.create({
    userUid,
    name,
    email,
    password,
    role,
    teamId: null,
  });

  await AuditService.logAction({
    actorId: user._id,
    teamId: user.teamId,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    metadata: {
      role: user.role,
      userUid: user.userUid,
    },
  });

  const token = signToken(user);

  res.status(201).json({
    message: 'Registration successful',
    token,
    user: await sanitizeUser(user),
    mustCollaborate: mustCollaborate(user),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const token = signToken(user);

  res.status(200).json({
    message: 'Login successful',
    token,
    user: await sanitizeUser(user),
    mustCollaborate: mustCollaborate(user),
  });
});

module.exports = {
  register,
  login,
};
