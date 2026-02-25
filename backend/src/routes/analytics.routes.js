const express = require('express');

const authMiddleware = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  getTeamAnalytics,
  getTeamsOverview,
  getUserAnalytics,
  exportTeamAnalyticsPdf,
} = require('../controllers/analytics.controller');
const {
  teamAnalyticsValidator,
  userAnalyticsValidator,
} = require('../validators/analytics.validator');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.get('/overview/teams', authMiddleware, authorizeRoles(ROLES.ADMIN), getTeamsOverview);
router.get('/team/:teamId', authMiddleware, teamAnalyticsValidator, validate, getTeamAnalytics);
router.get('/team/:teamId/export', authMiddleware, teamAnalyticsValidator, validate, exportTeamAnalyticsPdf);
router.get('/user/:userId', authMiddleware, userAnalyticsValidator, validate, getUserAnalytics);

module.exports = router;
