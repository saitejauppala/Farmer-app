const { body, param } = require('express-validator');

const { USER_UID_REGEX, normalizeUserUid } = require('../utils/userUid');

const sendInviteValidator = [
  body('inviteeUid')
    .notEmpty()
    .withMessage('inviteeUid is required')
    .bail()
    .custom((value) => USER_UID_REGEX.test(normalizeUserUid(value)))
    .withMessage('inviteeUid must follow format USR-XXXXXX'),
];

const respondInviteValidator = [
  param('id').isMongoId().withMessage('Invalid invite id'),
  body('action')
    .isIn(['accept', 'reject'])
    .withMessage("action must be either 'accept' or 'reject'"),
];

module.exports = {
  sendInviteValidator,
  respondInviteValidator,
};
