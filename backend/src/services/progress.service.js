const Team = require('../models/Team');
const RoleProgress = require('../models/RoleProgress');
const ApiError = require('../utils/apiError');
const AuditService = require('./audit.service');
const { TEAM_ROLES, ROLES } = require('../constants/roles');

const normalizeDate = (entryDate) => {
  const date = entryDate ? new Date(entryDate) : new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const hasTeamAccess = (requester, teamId) => {
  if (requester.role === ROLES.ADMIN) {
    return true;
  }

  return requester.teamId && String(requester.teamId) === String(teamId);
};

class ProgressService {
  static async createProgressEntry(payload, requester) {
    if (!TEAM_ROLES.includes(requester.role)) {
      throw new ApiError(403, 'Only role members can submit progress entries');
    }

    const team = await Team.findById(payload.teamId);
    if (!team) {
      throw new ApiError(404, 'Team not found');
    }

    if (!hasTeamAccess(requester, team._id)) {
      throw new ApiError(403, 'You cannot submit progress for this team');
    }

    const entryDate = normalizeDate(payload.entryDate);

    try {
      const progressEntry = await RoleProgress.create({
        teamId: payload.teamId,
        userId: requester._id,
        role: requester.role,
        percentage: payload.percentage,
        hoursSpent: payload.hoursSpent,
        notes: payload.notes,
        insights: requester.role === 'Analyzer' ? payload.insights || null : null,
        entryDate,
      });

      await AuditService.logAction({
        actorId: requester._id,
        teamId: payload.teamId,
        action: 'PROGRESS_CREATED',
        entityType: 'RoleProgress',
        entityId: progressEntry._id,
        metadata: {
          role: requester.role,
          percentage: payload.percentage,
          entryDate,
        },
      });

      return progressEntry;
    } catch (error) {
      if (error.code === 11000) {
        throw new ApiError(409, 'Progress entry already exists for this user on that date');
      }

      throw error;
    }
  }

  static async getTeamProgress(teamId, requester) {
    if (!hasTeamAccess(requester, teamId)) {
      throw new ApiError(403, 'You cannot access this team progress');
    }

    const team = await Team.findById(teamId);
    if (!team) {
      throw new ApiError(404, 'Team not found');
    }

    return RoleProgress.find({
      teamId,
      isDeleted: false,
    })
      .sort({ entryDate: -1, createdAt: -1 })
      .populate('userId', 'name email role');
  }

  static async softDeleteProgress(entryId, requester) {
    const entry = await RoleProgress.findById(entryId);
    if (!entry || entry.isDeleted) {
      throw new ApiError(404, 'Progress entry not found');
    }

    const canDelete = requester.role === ROLES.ADMIN || String(entry.userId) === String(requester._id);
    if (!canDelete) {
      throw new ApiError(403, 'You cannot delete this entry');
    }

    entry.isDeleted = true;
    entry.deletedAt = new Date();
    await entry.save();

    await AuditService.logAction({
      actorId: requester._id,
      teamId: entry.teamId,
      action: 'PROGRESS_SOFT_DELETED',
      entityType: 'RoleProgress',
      entityId: entry._id,
      metadata: {
        entryDate: entry.entryDate,
      },
    });

    return entry;
  }
}

module.exports = ProgressService;
