const asyncHandler = require('../utils/asyncHandler');
const ProgressService = require('../services/progress.service');

const createProgress = asyncHandler(async (req, res) => {
  const progressEntry = await ProgressService.createProgressEntry(req.body, req.user);

  res.status(201).json({
    message: 'Progress entry submitted',
    progressEntry,
  });
});

const getTeamProgress = asyncHandler(async (req, res) => {
  const progress = await ProgressService.getTeamProgress(req.params.teamId, req.user);

  res.status(200).json({
    progress,
  });
});

const softDeleteProgress = asyncHandler(async (req, res) => {
  const progressEntry = await ProgressService.softDeleteProgress(req.params.id, req.user);

  res.status(200).json({
    message: 'Progress entry archived',
    progressEntry,
  });
});

module.exports = {
  createProgress,
  getTeamProgress,
  softDeleteProgress,
};
