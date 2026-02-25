const Team = require('../models/Team');
const User = require('../models/User');
const CollaborationInvite = require('../models/CollaborationInvite');
const ApiError = require('../utils/apiError');
const AuditService = require('./audit.service');
const { TEAM_ROLES, ROLES } = require('../constants/roles');
const { createTeamUidCandidate } = require('../utils/teamUid');
const { normalizeUserUid } = require('../utils/userUid');

const DEFAULT_TEAM_WEIGHTS = {
  Developer: 25,
  Strategist: 25,
  Analyzer: 25,
  Presenter: 25,
};

const buildRoleAssignments = () => ({
  Developer: null,
  Strategist: null,
  Analyzer: null,
  Presenter: null,
});

const extractMemberIds = (team) =>
  TEAM_ROLES.map((role) => team.roleAssignments[role]).filter(Boolean).map(String);

const MAX_TEAM_CAPACITY = TEAM_ROLES.length;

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

const buildTeamMembers = (team) =>
  TEAM_ROLES.map((role) => {
    const user = team.roleAssignments?.[role];
    if (!user) {
      return null;
    }

    return {
      role,
      id: user._id,
      userUid: user.userUid,
      name: user.name,
      email: user.email,
    };
  }).filter(Boolean);

class CollaborationService {
  static async attachUserToTeam(team, user) {
    if (!TEAM_ROLES.includes(user.role)) {
      throw new ApiError(400, 'Only team role users can collaborate');
    }

    const occupiedBy = team.roleAssignments[user.role];
    if (occupiedBy && String(occupiedBy) !== String(user._id)) {
      throw new ApiError(400, `Role slot ${user.role} is already occupied in this team`);
    }

    const memberIds = extractMemberIds(team);
    const isExistingMember = memberIds.includes(String(user._id));
    if (!isExistingMember && memberIds.length >= MAX_TEAM_CAPACITY) {
      throw new ApiError(400, `Team already has maximum capacity of ${MAX_TEAM_CAPACITY}`);
    }

    team.roleAssignments[user.role] = user._id;
    await team.save();

    user.teamId = team._id;
    await user.save();
  }

  static async getMyCollaborationContext(userId) {
    const user = await User.findById(userId).select('name email role userUid teamId');
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    let team = null;
    if (user.teamId) {
      team = await Team.findById(user.teamId)
        .select('teamUid name projectTitle isProjectAssigned roleAssignments')
        .populate('roleAssignments.Developer', 'name email role userUid')
        .populate('roleAssignments.Strategist', 'name email role userUid')
        .populate('roleAssignments.Analyzer', 'name email role userUid')
        .populate('roleAssignments.Presenter', 'name email role userUid');
    }

    const incomingInvites = await CollaborationInvite.find({
      inviteeId: userId,
      status: 'pending',
    })
      .sort({ createdAt: -1 })
      .populate('inviterId', 'name email role userUid')
      .populate('teamId', 'teamUid name');

    const outgoingInvites = await CollaborationInvite.find({
      inviterId: userId,
      status: 'pending',
    })
      .sort({ createdAt: -1 })
      .populate('inviteeId', 'name email role userUid')
      .populate('teamId', 'teamUid name');

    return {
      me: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        userUid: user.userUid,
        teamId: user.teamId,
      },
      team: team
        ? {
            id: team._id,
            teamUid: team.teamUid,
            name: team.name,
            projectTitle: team.projectTitle,
            isProjectAssigned: team.isProjectAssigned,
            members: buildTeamMembers(team),
          }
        : null,
      incomingInvites: incomingInvites.map((invite) => ({
        id: invite._id,
        createdAt: invite.createdAt,
        inviter: invite.inviterId
          ? {
              id: invite.inviterId._id,
              name: invite.inviterId.name,
              email: invite.inviterId.email,
              role: invite.inviterId.role,
              userUid: invite.inviterId.userUid,
            }
          : null,
        team: invite.teamId
          ? {
              id: invite.teamId._id,
              teamUid: invite.teamId.teamUid,
              name: invite.teamId.name,
            }
          : null,
      })),
      outgoingInvites: outgoingInvites.map((invite) => ({
        id: invite._id,
        createdAt: invite.createdAt,
        invitee: invite.inviteeId
          ? {
              id: invite.inviteeId._id,
              name: invite.inviteeId.name,
              email: invite.inviteeId.email,
              role: invite.inviteeId.role,
              userUid: invite.inviteeId.userUid,
            }
          : null,
        team: invite.teamId
          ? {
              id: invite.teamId._id,
              teamUid: invite.teamId.teamUid,
              name: invite.teamId.name,
            }
          : null,
      })),
    };
  }

  static async sendInvite(inviterId, inviteeUid) {
    const inviter = await User.findById(inviterId).select('name email role userUid teamId');
    if (!inviter) {
      throw new ApiError(404, 'Inviter not found');
    }

    if (inviter.role === ROLES.ADMIN) {
      throw new ApiError(400, 'Admin users cannot send collaboration invites');
    }

    const normalizedInviteeUid = normalizeUserUid(inviteeUid);
    const invitee = await User.findOne({ userUid: normalizedInviteeUid }).select(
      'name email role userUid teamId'
    );
    if (!invitee) {
      throw new ApiError(404, 'Invitee user UID not found');
    }

    if (String(inviter._id) === String(invitee._id)) {
      throw new ApiError(400, 'You cannot invite yourself');
    }

    if (invitee.role === ROLES.ADMIN) {
      throw new ApiError(400, 'Cannot invite admin users to collaboration teams');
    }

    if (inviter.teamId && invitee.teamId && String(inviter.teamId) === String(invitee.teamId)) {
      throw new ApiError(400, 'Both users are already in the same team');
    }

    if (inviter.teamId && invitee.teamId && String(inviter.teamId) !== String(invitee.teamId)) {
      throw new ApiError(400, 'Invitee is already part of another team');
    }

    if (!inviter.teamId && invitee.teamId) {
      throw new ApiError(400, 'Invitee is already in a team. Ask a team member to invite you.');
    }

    if (inviter.teamId) {
      const inviterTeam = await Team.findById(inviter.teamId);
      if (!inviterTeam) {
        throw new ApiError(404, 'Inviter team not found');
      }

      if (
        inviterTeam.roleAssignments[invitee.role] &&
        String(inviterTeam.roleAssignments[invitee.role]) !== String(invitee._id)
      ) {
        throw new ApiError(400, `Role slot ${invitee.role} is already occupied in inviter team`);
      }

      const memberCount = extractMemberIds(inviterTeam).length;
      const inviteeIsMember = extractMemberIds(inviterTeam).includes(String(invitee._id));
      if (!inviteeIsMember && memberCount >= MAX_TEAM_CAPACITY) {
        throw new ApiError(400, `Inviter team already has maximum capacity of ${MAX_TEAM_CAPACITY}`);
      }
    }

    const existingPending = await CollaborationInvite.findOne({
      status: 'pending',
      $or: [
        { inviterId: inviter._id, inviteeId: invitee._id },
        { inviterId: invitee._id, inviteeId: inviter._id },
      ],
    }).select('_id');

    if (existingPending) {
      throw new ApiError(409, 'A pending invite already exists between these users');
    }

    const invite = await CollaborationInvite.create({
      inviterId: inviter._id,
      inviteeId: invitee._id,
      teamId: inviter.teamId || null,
      status: 'pending',
    });

    await AuditService.logAction({
      actorId: inviter._id,
      teamId: inviter.teamId || null,
      action: 'COLLAB_INVITE_SENT',
      entityType: 'CollaborationInvite',
      entityId: invite._id,
      metadata: {
        inviterUid: inviter.userUid,
        inviteeUid: invitee.userUid,
      },
    });

    return invite;
  }

  static async respondInvite(inviteId, inviteeId, action) {
    const invite = await CollaborationInvite.findById(inviteId);
    if (!invite || invite.status !== 'pending') {
      throw new ApiError(404, 'Pending invite not found');
    }

    if (String(invite.inviteeId) !== String(inviteeId)) {
      throw new ApiError(403, 'You cannot respond to this invite');
    }

    if (action === 'reject') {
      invite.status = 'rejected';
      await invite.save();

      await AuditService.logAction({
        actorId: inviteeId,
        teamId: invite.teamId || null,
        action: 'COLLAB_INVITE_REJECTED',
        entityType: 'CollaborationInvite',
        entityId: invite._id,
      });

      return { invite, team: null };
    }

    const inviter = await User.findById(invite.inviterId);
    const invitee = await User.findById(invite.inviteeId);
    if (!inviter || !invitee) {
      throw new ApiError(404, 'Invite users no longer exist');
    }

    if (inviter.role === ROLES.ADMIN || invitee.role === ROLES.ADMIN) {
      throw new ApiError(400, 'Admin users are not part of collaboration teams');
    }

    if (inviter.teamId && invitee.teamId && String(inviter.teamId) !== String(invitee.teamId)) {
      throw new ApiError(400, 'Users are already in different teams');
    }

    let team = null;

    if (invite.teamId) {
      team = await Team.findById(invite.teamId);
      if (!team) {
        throw new ApiError(404, 'Team linked to this invite no longer exists');
      }
    } else if (inviter.teamId) {
      team = await Team.findById(inviter.teamId);
    } else if (invitee.teamId) {
      team = await Team.findById(invitee.teamId);
    }

    if (!team) {
      const teamUid = await generateUniqueTeamUid();
      team = await Team.create({
        teamUid,
        name: `Collab ${teamUid.slice(-6)}`,
        projectTitle: null,
        startDate: null,
        targetDate: null,
        isProjectAssigned: false,
        createdBy: inviter._id,
        roleAssignments: buildRoleAssignments(),
        roleWeights: DEFAULT_TEAM_WEIGHTS,
      });
    }

    await this.attachUserToTeam(team, inviter);
    await this.attachUserToTeam(team, invitee);

    invite.status = 'accepted';
    invite.teamId = team._id;
    await invite.save();

    await AuditService.logAction({
      actorId: inviteeId,
      teamId: team._id,
      action: 'COLLAB_INVITE_ACCEPTED',
      entityType: 'CollaborationInvite',
      entityId: invite._id,
      metadata: {
        teamUid: team.teamUid,
      },
    });

    const hydratedTeam = await Team.findById(team._id)
      .select('teamUid name projectTitle isProjectAssigned roleAssignments')
      .populate('roleAssignments.Developer', 'name email role userUid')
      .populate('roleAssignments.Strategist', 'name email role userUid')
      .populate('roleAssignments.Analyzer', 'name email role userUid')
      .populate('roleAssignments.Presenter', 'name email role userUid');

    return {
      invite,
      team: hydratedTeam,
    };
  }
}

module.exports = CollaborationService;
