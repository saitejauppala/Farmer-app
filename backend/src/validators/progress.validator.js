const { body, param } = require('express-validator');

const createProgressValidator = [
  body('teamId').isMongoId().withMessage('Valid teamId is required'),
  body('percentage')
    .isFloat({ min: 0, max: 100 })
    .withMessage('percentage must be a number between 0 and 100'),
  body('hoursSpent').isFloat({ min: 0, max: 24 }).withMessage('hoursSpent must be between 0 and 24'),
  body('notes').trim().notEmpty().withMessage('notes are required').isLength({ max: 3000 }),
  body('insights').optional({ nullable: true }).isString().isLength({ max: 5000 }),
  body('entryDate').optional().isISO8601().withMessage('entryDate must be a valid date'),
];

const progressTeamValidator = [param('teamId').isMongoId().withMessage('Invalid team id')];

const progressEntryIdValidator = [param('id').isMongoId().withMessage('Invalid progress entry id')];

module.exports = {
  createProgressValidator,
  progressTeamValidator,
  progressEntryIdValidator,
};
