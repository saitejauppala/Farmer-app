const express = require('express');

const authMiddleware = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  updateTeamWeights,
  assignProjectToTeam,
  getTeamAuditLogs,
  removeTeamMember,
} = require('../controllers/admin.controller');
const {
  weightValidator,
  projectAssignmentValidator,
  auditLogValidator,
  removeMemberValidator,
} = require('../validators/admin.validator');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.patch(
  '/team/:id/weights',
  authMiddleware,
  authorizeRoles(ROLES.ADMIN),
  weightValidator,
  validate,
  updateTeamWeights
);
router.patch(
  '/team/:id/project-assignment',
  authMiddleware,
  authorizeRoles(ROLES.ADMIN),
  projectAssignmentValidator,
  validate,
  assignProjectToTeam
);
router.get(
  '/team/:id/audit-logs',
  authMiddleware,
  authorizeRoles(ROLES.ADMIN),
  auditLogValidator,
  validate,
  getTeamAuditLogs
);
router.delete(
  '/team/:id/member/:role',
  authMiddleware,
  authorizeRoles(ROLES.ADMIN),
  removeMemberValidator,
  validate,
  removeTeamMember
);

module.exports = router;
