'use strict';

const { Router } = require('express');
const validateJoi = require('../../middleware/validateJoi');
const { jwtVerify } = require('../../middleware/auth');
const controller = require('./leaderboard.controller');
const validators = require('./leaderboard.validators');

const router = Router();

router.get('/monthly', jwtVerify, validateJoi(validators.monthlyQuery), controller.getMonthly);
router.get(
  '/monthly/ward/:wardId',
  jwtVerify,
  validateJoi(validators.wardParams),
  controller.getMonthlyByWard,
);

module.exports = router;
