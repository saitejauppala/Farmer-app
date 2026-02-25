const express = require('express');

const authMiddleware = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  getMyCollaboration,
  sendInvite,
  respondInvite,
} = require('../controllers/collaboration.controller');
const {
  sendInviteValidator,
  respondInviteValidator,
} = require('../validators/collaboration.validator');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.get(
  '/me',
  authMiddleware,
  authorizeRoles(ROLES.DEVELOPER, ROLES.STRATEGIST, ROLES.ANALYZER, ROLES.PRESENTER),
  getMyCollaboration
);
router.post(
  '/invite',
  authMiddleware,
  authorizeRoles(ROLES.DEVELOPER, ROLES.STRATEGIST, ROLES.ANALYZER, ROLES.PRESENTER),
  sendInviteValidator,
  validate,
  sendInvite
);
router.patch(
  '/invite/:id/respond',
  authMiddleware,
  authorizeRoles(ROLES.DEVELOPER, ROLES.STRATEGIST, ROLES.ANALYZER, ROLES.PRESENTER),
  respondInviteValidator,
  validate,
  respondInvite
);

module.exports = router;
