const Team = require('../models/Team');
const User = require('../models/User');
const CollaborationInvite = require('../models/CollaborationInvite');
const ApiError = require('../utils/apiError');
const AuditService = require('./audit.service');
const { TEAM_ROLES, ROLES } = require('../constants/roles');
const { TEAM_UID_REGEX, normalizeTeamUid, createTeamUidCandidate } = require('../utils/teamUid');

const DEFAULT_WEIGHTS = {
  Developer: 25,
  Strategist: 25,
  Analyzer: 25,
  Presenter: 25,
};

const normalizeWeights = (weights = {}) => {
  const merged = {
    ...DEFAULT_WEIGHTS,
    ...weights,
  };

  const sum = TEAM_ROLES.reduce((acc, role) => acc + Number(merged[role] || 0), 0);

  if (Math.abs(sum - 100) > 0.01) {
    throw new ApiError(400, 'Role weights must sum to 100');
  }

  return TEAM_ROLES.reduce((acc, role) => {
    acc[role] = Number(merged[role]);
    return acc;
  }, {});
};

const validateDateRange = (startDate, targetDate) => {
  const start = new Date(startDate);
  const target = new Date(targetDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(target.getTime())) {
    throw new ApiError(400, 'Invalid startDate or targetDate');
  }

  if (target <= start) {
    throw new ApiError(400, 'targetDate must be after startDate');
  }

  return { start, target };
};

const assertTeamAccess = (requester, teamId) => {
  if (!requester) {
    return;
  }

  if (requester.role === ROLES.ADMIN) {
    return;
  }

  if (!requester.teamId || String(requester.teamId) !== String(teamId)) {
    throw new ApiError(403, 'You do not have access to this team');
  }
};

const normalizeRoleAssignments = (roleAssignments = {}) =>
  TEAM_ROLES.reduce((acc, role) => {
    const rawValue = roleAssignments[role];
    acc[role] = rawValue ? rawValue : null;
    return acc;
  }, {});

const populateTeamById = (teamId) =>
  Team.findById(teamId)
    .populate('createdBy', 'name email role')
    .populate('roleAssignments.Developer', 'name email role userUid')
    .populate('roleAssignments.Strategist', 'name email role userUid')
    .populate('roleAssignments.Analyzer', 'name email role userUid')
    .populate('roleAssignments.Presenter', 'name email role userUid');

const ensureTeamUidIsValid = (teamUid) => {
  const normalized = normalizeTeamUid(teamUid);
  if (!TEAM_UID_REGEX.test(normalized)) {
    throw new ApiError(400, 'teamUid must follow format TEAM-XXXXXX');
  }
  return normalized;
};

const generateUniqueTeamUid = async () => {
  for (let attempts = 0; attempts < 25; attempts += 1) {
    const candidate = createTeamUidCandidate();
    // eslint-disable-next-line no-await-in-loop
    const existing = await Team.findOne({ teamUid: candidate }).select('_id').lean();
    if (!existing) {
      return candidate;
    }
  }

  throw new ApiError(500, 'Unable to generate unique team UID');
};

const resolveProvidedTeamUid = async (teamUid) => {
  if (!teamUid) {
    return generateUniqueTeamUid();
  }

  const normalized = ensureTeamUidIsValid(teamUid);
  const existing = await Team.findOne({ teamUid: normalized }).select('_id').lean();
  if (existing) {
    throw new ApiError(409, 'teamUid already exists');
  }

  return normalized;
};

class TeamService {
  static async createTeam(payload, actorId) {
    const { start, target } = validateDateRange(payload.startDate, payload.targetDate);
    const roleWeights = normalizeWeights(payload.roleWeights);
    const roleAssignments = normalizeRoleAssignments(payload.roleAssignments || {});
    const assignedUserIds = TEAM_ROLES.map((role) => roleAssignments[role]).filter(Boolean);
    const teamUid = await resolveProvidedTeamUid(payload.teamUid);

    if (assignedUserIds.length > TEAM_ROLES.length) {
      throw new ApiError(400, `Max team capacity is ${TEAM_ROLES.length} members`);
    }

    if (new Set(assignedUserIds.map(String)).size !== assignedUserIds.length) {
      throw new ApiError(400, 'A user cannot be assigned to multiple team roles');
    }

    for (const role of TEAM_ROLES) {
      const userId = roleAssignments[role];
      if (!userId) {
        // eslint-disable-next-line no-continue
        continue;
      }

      // eslint-disable-next-line no-await-in-loop
      const user = await User.findById(userId);
      if (!user) {
        throw new ApiError(404, `Assigned user not found for role ${role}`);
      }

      if (user.role === ROLES.ADMIN) {
        throw new ApiError(400, `Admin user cannot be assigned to team role ${role}`);
      }

      if (user.teamId) {
        const assignedTeam = await Team.findById(user.teamId).select('teamUid').lean();
        throw new ApiError(
          400,
          `Assigned user for role ${role} already belongs to team ${assignedTeam?.teamUid || user.teamId}`
        );
      }
    }

    const team = await Team.create({
      teamUid,
      name: payload.name,
      projectTitle: payload.projectTitle,
      startDate: start,
      targetDate: target,
      isProjectAssigned: true,
      createdBy: actorId,
      roleAssignments,
      roleWeights,
    });

    for (const role of TEAM_ROLES) {
      const userId = roleAssignments[role];
      if (!userId) {
        // eslint-disable-next-line no-continue
        continue;
      }

      // eslint-disable-next-line no-await-in-loop
      await User.findByIdAndUpdate(userId, {
        $set: {
          teamId: team._id,
          role,
        },
      });
    }

    await AuditService.logAction({
      actorId,
      teamId: team._id,
      action: 'TEAM_CREATED',
      entityType: 'Team',
      entityId: team._id,
      metadata: {
        teamUid: team.teamUid,
        projectTitle: team.projectTitle,
      },
    });

    return populateTeamById(team._id);
  }

  static async getTeamById(teamId, requester) {
    assertTeamAccess(requester, teamId);

    const team = await populateTeamById(teamId);

    if (!team) {
      throw new ApiError(404, 'Team not found');
    }

    return team;
  }

  static async listTeams(requester) {
    if (!requester || requester.role !== ROLES.ADMIN) {
      throw new ApiError(403, 'Only admin can list all teams');
    }

    return Team.find({})
      .sort({ createdAt: -1 })
      .select(
        'teamUid name projectTitle startDate targetDate isProjectAssigned roleAssignments roleWeights createdAt'
      );
  }

  static async updateWeights(teamId, weights, actorId) {
    const team = await Team.findById(teamId);
    if (!team) {
      throw new ApiError(404, 'Team not found');
    }

    team.roleWeights = normalizeWeights(weights);
    await team.save();

    await AuditService.logAction({
      actorId,
      teamId: team._id,
      action: 'TEAM_WEIGHTS_UPDATED',
      entityType: 'Team',
      entityId: team._id,
      metadata: {
        teamUid: team.teamUid,
        roleWeights: team.roleWeights,
      },
    });

    return team;
  }

  static async assignProjectToTeam(teamId, payload, actorId) {
    const team = await Team.findById(teamId);
    if (!team) {
      throw new ApiError(404, 'Team not found');
    }

    const { start, target } = validateDateRange(payload.startDate, payload.targetDate);
    const incomingAssignments = payload.roleAssignments || {};
    const mergedAssignments = normalizeRoleAssignments({
      ...team.roleAssignments.toObject(),
      ...incomingAssignments,
    });

    const assignedUserIds = TEAM_ROLES.map((role) => mergedAssignments[role]).filter(Boolean);
    if (assignedUserIds.length > TEAM_ROLES.length) {
      throw new ApiError(400, `Max team capacity is ${TEAM_ROLES.length} members`);
    }

    if (new Set(assignedUserIds.map(String)).size !== assignedUserIds.length) {
      throw new ApiError(400, 'A user cannot be assigned to multiple team roles');
    }

    for (const role of TEAM_ROLES) {
      const userId = mergedAssignments[role];
      if (!userId) {
        // eslint-disable-next-line no-continue
        continue;
      }

      // eslint-disable-next-line no-await-in-loop
      const user = await User.findById(userId);
      if (!user) {
        throw new ApiError(404, `Assigned user not found for role ${role}`);
      }

      if (user.role === ROLES.ADMIN) {
        throw new ApiError(400, `Admin user cannot be assigned to team role ${role}`);
      }

      if (user.teamId && String(user.teamId) !== String(team._id)) {
        const assignedTeam = await Team.findById(user.teamId).select('teamUid').lean();
        throw new ApiError(
          400,
          `Assigned user for role ${role} already belongs to team ${assignedTeam?.teamUid || user.teamId}`
        );
      }
    }

    const previousAssignedIds = TEAM_ROLES.map((role) => team.roleAssignments[role])
      .filter(Boolean)
      .map(String);
    const finalAssignedIds = assignedUserIds.map(String);

    const removedUserIds = previousAssignedIds.filter((userId) => !finalAssignedIds.includes(userId));

    team.projectTitle = payload.projectTitle;
    team.startDate = start;
    team.targetDate = target;
    team.isProjectAssigned = true;
    team.roleAssignments = mergedAssignments;
    await team.save();

    for (const role of TEAM_ROLES) {
      const userId = mergedAssignments[role];
      if (!userId) {
        // eslint-disable-next-line no-continue
        continue;
      }

      // eslint-disable-next-line no-await-in-loop
      await User.findByIdAndUpdate(userId, {
        $set: {
          teamId: team._id,
          role,
          isActive: true,
        },
      });
    }

    if (removedUserIds.length > 0) {
      await User.updateMany(
        {
          _id: { $in: removedUserIds },
          teamId: team._id,
        },
        {
          $set: {
            teamId: null,
          },
        }
      );
    }

    await AuditService.logAction({
      actorId,
      teamId: team._id,
      action: 'TEAM_PROJECT_ASSIGNED',
      entityType: 'Team',
      entityId: team._id,
      metadata: {
        teamUid: team.teamUid,
        projectTitle: team.projectTitle,
        startDate: team.startDate,
        targetDate: team.targetDate,
        roleAssignments: team.roleAssignments,
      },
    });

    return populateTeamById(team._id);
  }

  static async removeMember(teamId, role, actorId) {
    if (!TEAM_ROLES.includes(role)) {
      throw new ApiError(400, 'Invalid team role supplied');
    }

    const team = await Team.findById(teamId);
    if (!team) {
      throw new ApiError(404, 'Team not found');
    }

    const memberId = team.roleAssignments[role];
    if (!memberId) {
      throw new ApiError(404, `No member is assigned for role ${role}`);
    }

    team.roleAssignments[role] = null;
    await team.save();

    await User.updateOne(
      {
        _id: memberId,
        teamId: team._id,
      },
      {
        $set: {
          teamId: null,
        },
      }
    );

    await CollaborationInvite.updateMany(
      {
        status: 'pending',
        teamId: team._id,
        $or: [{ inviterId: memberId }, { inviteeId: memberId }],
      },
      {
        $set: {
          status: 'cancelled',
        },
      }
    );

    await AuditService.logAction({
      actorId,
      teamId: team._id,
      action: 'TEAM_MEMBER_REMOVED',
      entityType: 'Team',
      entityId: team._id,
      metadata: {
        role,
        removedUserId: memberId,
      },
    });

    return populateTeamById(team._id);
  }
}

module.exports = TeamService;
