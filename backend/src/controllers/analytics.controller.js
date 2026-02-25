const asyncHandler = require('../utils/asyncHandler');
const AnalyticsService = require('../services/analytics.service');
const { buildTeamAnalyticsPdf } = require('../utils/pdfExport');

const getTeamAnalytics = asyncHandler(async (req, res) => {
  const analytics = await AnalyticsService.getTeamAnalytics(req.params.teamId, req.user);

  res.status(200).json({
    analytics,
  });
});

const getTeamsOverview = asyncHandler(async (req, res) => {
  const overview = await AnalyticsService.getTeamsOverview(req.user);

  res.status(200).json({
    overview,
  });
});

const getUserAnalytics = asyncHandler(async (req, res) => {
  const analytics = await AnalyticsService.getUserAnalytics(req.params.userId, req.user);

  res.status(200).json({
    analytics,
  });
});

const exportTeamAnalyticsPdf = asyncHandler(async (req, res) => {
  const analytics = await AnalyticsService.getTeamAnalytics(req.params.teamId, req.user);
  const pdfBuffer = await buildTeamAnalyticsPdf(analytics);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename=team-analytics-${req.params.teamId}-${Date.now()}.pdf`
  );

  res.status(200).send(pdfBuffer);
});

module.exports = {
  getTeamAnalytics,
  getTeamsOverview,
  getUserAnalytics,
  exportTeamAnalyticsPdf,
};
