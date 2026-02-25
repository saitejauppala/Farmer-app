const { body, param, query } = require('express-validator');
const { TEAM_ROLES } = require('../constants/roles');

const weightValidator = [
  param('id').isMongoId().withMessage('Invalid team id'),
  body('weights').isObject().withMessage('weights object is required'),
  body('weights.Developer').isFloat({ min: 0, max: 100 }).withMessage('Developer weight is invalid'),
  body('weights.Strategist').isFloat({ min: 0, max: 100 }).withMessage('Strategist weight is invalid'),
  body('weights.Analyzer').isFloat({ min: 0, max: 100 }).withMessage('Analyzer weight is invalid'),
  body('weights.Presenter').isFloat({ min: 0, max: 100 }).withMessage('Presenter weight is invalid'),
  body('weights').custom((weights) => {
    const sum = ['Developer', 'Strategist', 'Analyzer', 'Presenter']
      .map((k) => Number(weights[k] || 0))
      .reduce((acc, value) => acc + value, 0);

    if (Math.abs(sum - 100) > 0.01) {
      throw new Error('Role weights must sum to 100');
    }

    return true;
  }),
];

const projectAssignmentValidator = [
  param('id').isMongoId().withMessage('Invalid team id'),
  body('projectTitle').trim().notEmpty().withMessage('projectTitle is required').isLength({ max: 200 }),
  body('startDate').isISO8601().withMessage('Valid startDate is required'),
  body('targetDate').isISO8601().withMessage('Valid targetDate is required'),
  body('roleAssignments').optional().isObject().withMessage('roleAssignments must be an object'),
  body('roleAssignments.Developer').optional({ nullable: true, checkFalsy: true }).isMongoId(),
  body('roleAssignments.Strategist').optional({ nullable: true, checkFalsy: true }).isMongoId(),
  body('roleAssignments.Analyzer').optional({ nullable: true, checkFalsy: true }).isMongoId(),
  body('roleAssignments.Presenter').optional({ nullable: true, checkFalsy: true }).isMongoId(),
];

const auditLogValidator = [
  param('id').isMongoId().withMessage('Invalid team id'),
  query('limit').optional().isInt({ min: 1, max: 500 }).withMessage('limit must be between 1 and 500'),
];

const removeMemberValidator = [
  param('id').isMongoId().withMessage('Invalid team id'),
  param('role').isIn(TEAM_ROLES).withMessage(`role must be one of: ${TEAM_ROLES.join(', ')}`),
];

module.exports = {
  weightValidator,
  projectAssignmentValidator,
  auditLogValidator,
  removeMemberValidator,
};
