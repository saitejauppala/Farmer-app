const { param } = require('express-validator');

const teamAnalyticsValidator = [param('teamId').isMongoId().withMessage('Invalid team id')];

const userAnalyticsValidator = [param('userId').isMongoId().withMessage('Invalid user id')];

module.exports = {
  teamAnalyticsValidator,
  userAnalyticsValidator,
};
