'use strict';

const { Router } = require('express');
const validateJoi = require('../../middleware/validateJoi');
const { jwtVerify } = require('../../middleware/auth');
const controller = require('./points.controller');
const validators = require('./points.validators');

const router = Router();

router.get('/balance', jwtVerify, controller.getBalance);
router.get('/mine', jwtVerify, validateJoi(validators.listQuery), controller.listMine);

module.exports = router;
