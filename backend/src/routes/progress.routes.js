const express = require('express');

const authMiddleware = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  createProgress,
  getTeamProgress,
  softDeleteProgress,
} = require('../controllers/progress.controller');
const {
  createProgressValidator,
  progressTeamValidator,
  progressEntryIdValidator,
} = require('../validators/progress.validator');

const router = express.Router();

router.post('/', authMiddleware, createProgressValidator, validate, createProgress);
router.get('/:teamId', authMiddleware, progressTeamValidator, validate, getTeamProgress);
router.delete('/:id', authMiddleware, progressEntryIdValidator, validate, softDeleteProgress);

module.exports = router;
