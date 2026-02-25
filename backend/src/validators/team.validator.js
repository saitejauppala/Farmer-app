const { body, param } = require('express-validator');

const { TEAM_UID_REGEX } = require('../utils/teamUid');

const createTeamValidator = [
  body('teamUid')
    .optional({ nullable: true, checkFalsy: true })
    .custom((value) => TEAM_UID_REGEX.test(String(value).trim().toUpperCase()))
    .withMessage('teamUid must follow format TEAM-XXXXXX'),
  body('name').trim().notEmpty().withMessage('Team name is required').isLength({ max: 120 }),
  body('projectTitle').trim().notEmpty().withMessage('Project title is required').isLength({ max: 200 }),
  body('startDate').isISO8601().withMessage('Valid startDate is required'),
  body('targetDate').isISO8601().withMessage('Valid targetDate is required'),
  body('roleAssignments').optional().isObject().withMessage('roleAssignments must be an object'),
  body('roleAssignments.Developer').optional({ nullable: true, checkFalsy: true }).isMongoId(),
  body('roleAssignments.Strategist').optional({ nullable: true, checkFalsy: true }).isMongoId(),
  body('roleAssignments.Analyzer').optional({ nullable: true, checkFalsy: true }).isMongoId(),
  body('roleAssignments.Presenter').optional({ nullable: true, checkFalsy: true }).isMongoId(),
  body('roleWeights').optional().isObject().withMessage('roleWeights must be an object'),
  body('roleWeights.Developer').optional().isFloat({ min: 0, max: 100 }),
  body('roleWeights.Strategist').optional().isFloat({ min: 0, max: 100 }),
  body('roleWeights.Analyzer').optional().isFloat({ min: 0, max: 100 }),
  body('roleWeights.Presenter').optional().isFloat({ min: 0, max: 100 }),
];

const teamIdParamValidator = [param('id').isMongoId().withMessage('Invalid team id')];

module.exports = {
  createTeamValidator,
  teamIdParamValidator,
};
