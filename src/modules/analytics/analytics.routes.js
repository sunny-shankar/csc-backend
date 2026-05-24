'use strict';

const { Router } = require('express');
const { jwtVerify, roleGuard } = require('../../middleware/auth');
const controller = require('./analytics.controller');

const router = Router();
const adminOnly = [jwtVerify, roleGuard('admin')];

router.get('/dashboard', ...adminOnly, controller.getDashboard);

module.exports = router;
