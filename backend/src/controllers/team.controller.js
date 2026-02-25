const asyncHandler = require('../utils/asyncHandler');
const TeamService = require('../services/team.service');

const createTeam = asyncHandler(async (req, res) => {
  const team = await TeamService.createTeam(req.body, req.user._id);

  res.status(201).json({
    message: 'Team created successfully',
    team,
  });
});

const getTeamById = asyncHandler(async (req, res) => {
  const team = await TeamService.getTeamById(req.params.id, req.user);

  res.status(200).json({
    team,
  });
});

const listTeams = asyncHandler(async (req, res) => {
  const teams = await TeamService.listTeams(req.user);

  res.status(200).json({
    teams,
  });
});

module.exports = {
  createTeam,
  getTeamById,
  listTeams,
};
