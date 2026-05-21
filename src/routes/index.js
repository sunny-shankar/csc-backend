'use strict';

const { Router } = require('express');
const healthRoutes = require('./health');
const authRoutes = require('../modules/auth/auth.routes');
const usersRoutes = require('../modules/users/users.routes');

const router = Router();

router.use('/health', healthRoutes);

const v1 = Router();
v1.use('/auth', authRoutes);
v1.use('/users', usersRoutes);
router.use('/v1', v1);

module.exports = router;
