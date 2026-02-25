const asyncHandler = require('../utils/asyncHandler');

const TeamService = require('../services/team.service');
const AuditService = require('../services/audit.service');

const updateTeamWeights = asyncHandler(async (req, res) => {
  const team = await TeamService.updateWeights(req.params.id, req.body.weights, req.user._id);

  res.status(200).json({
    message: 'Team role weights updated',
    team,
  });
});

const assignProjectToTeam = asyncHandler(async (req, res) => {
  const team = await TeamService.assignProjectToTeam(req.params.id, req.body, req.user._id);

  res.status(200).json({
    message: 'Project assigned to team successfully',
    team,
  });
});

const getTeamAuditLogs = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit || 100);
  const logs = await AuditService.getTeamAuditLogs(req.params.id, limit);

  res.status(200).json({
    logs,
  });
});

const removeTeamMember = asyncHandler(async (req, res) => {
  const team = await TeamService.removeMember(req.params.id, req.params.role, req.user._id);

  res.status(200).json({
    message: `Removed ${req.params.role} member from team successfully`,
    team,
  });
});

module.exports = {
  updateTeamWeights,
  assignProjectToTeam,
  getTeamAuditLogs,
  removeTeamMember,
};
