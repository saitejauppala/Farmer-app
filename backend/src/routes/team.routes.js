const express = require('express');

const authMiddleware = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const { createTeam, getTeamById, listTeams } = require('../controllers/team.controller');
const { createTeamValidator, teamIdParamValidator } = require('../validators/team.validator');
const { ROLES } = require('../constants/roles');

const router = express.Router();

router.post('/', authMiddleware, authorizeRoles(ROLES.ADMIN), createTeamValidator, validate, createTeam);
router.get('/', authMiddleware, authorizeRoles(ROLES.ADMIN), listTeams);
router.get('/:id', authMiddleware, teamIdParamValidator, validate, getTeamById);

module.exports = router;
