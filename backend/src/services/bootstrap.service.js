const User = require('../models/User');
const Team = require('../models/Team');
const { ROLES } = require('../constants/roles');
const { createTeamUidCandidate } = require('../utils/teamUid');
const { createUserUidCandidate } = require('../utils/userUid');

const DEFAULT_ADMIN = Object.freeze({
  name: 'System Admin',
  email: '25505a0523@pvpsit.ac.in',
  password: 'Saiteja@1982',
  role: ROLES.ADMIN,
});

const generateMissingTeamUid = async () => {
  for (let attempts = 0; attempts < 25; attempts += 1) {
    const candidate = createTeamUidCandidate();
    // eslint-disable-next-line no-await-in-loop
    const existing = await Team.findOne({ teamUid: candidate }).select('_id').lean();
    if (!existing) {
      return candidate;
    }
  }

  throw new Error('Unable to generate unique team UID during bootstrap');
};

const generateMissingUserUid = async () => {
  for (let attempts = 0; attempts < 25; attempts += 1) {
    const candidate = createUserUidCandidate();
    // eslint-disable-next-line no-await-in-loop
    const existing = await User.findOne({ userUid: candidate }).select('_id').lean();
    if (!existing) {
      return candidate;
    }
  }

  throw new Error('Unable to generate unique user UID during bootstrap');
};

class BootstrapService {
  static async ensureDefaultAdmin() {
    const existingAdmin = await User.findOne({ email: DEFAULT_ADMIN.email }).select('+password');

    if (!existingAdmin) {
      const userUid = await generateMissingUserUid();

      await User.create({
        userUid,
        name: DEFAULT_ADMIN.name,
        email: DEFAULT_ADMIN.email,
        password: DEFAULT_ADMIN.password,
        role: DEFAULT_ADMIN.role,
      });

      // eslint-disable-next-line no-console
      console.log(`Default admin created: ${DEFAULT_ADMIN.email} (${userUid})`);
      return;
    }

    const passwordMatches = await existingAdmin.comparePassword(DEFAULT_ADMIN.password);
    let hasChanges = false;

    if (!passwordMatches) {
      existingAdmin.password = DEFAULT_ADMIN.password;
      hasChanges = true;
    }

    if (existingAdmin.role !== ROLES.ADMIN) {
      existingAdmin.role = ROLES.ADMIN;
      hasChanges = true;
    }

    if (!existingAdmin.userUid) {
      existingAdmin.userUid = await generateMissingUserUid();
      hasChanges = true;
    }

    if (!existingAdmin.isActive) {
      existingAdmin.isActive = true;
      hasChanges = true;
    }

    if (hasChanges) {
      await existingAdmin.save();
      // eslint-disable-next-line no-console
      console.log(`Default admin synchronized: ${DEFAULT_ADMIN.email}`);
    }
  }

  static async ensureTeamUids() {
    const teamsWithoutUid = await Team.find({
      $or: [{ teamUid: { $exists: false } }, { teamUid: null }, { teamUid: '' }],
    }).select('_id');

    for (const team of teamsWithoutUid) {
      // eslint-disable-next-line no-await-in-loop
      const teamUid = await generateMissingTeamUid();
      // eslint-disable-next-line no-await-in-loop
      await Team.updateOne({ _id: team._id }, { $set: { teamUid } });
      // eslint-disable-next-line no-console
      console.log(`Backfilled teamUid ${teamUid} for team ${team._id}`);
    }
  }

  static async ensureUserUids() {
    const usersWithoutUid = await User.find({
      $or: [{ userUid: { $exists: false } }, { userUid: null }, { userUid: '' }],
    }).select('_id');

    for (const user of usersWithoutUid) {
      // eslint-disable-next-line no-await-in-loop
      const userUid = await generateMissingUserUid();
      // eslint-disable-next-line no-await-in-loop
      await User.updateOne({ _id: user._id }, { $set: { userUid } });
      // eslint-disable-next-line no-console
      console.log(`Backfilled userUid ${userUid} for user ${user._id}`);
    }
  }
}

module.exports = BootstrapService;
