'use strict';

const { Router } = require('express');
const healthRoutes = require('./health');

const router = Router();

router.use('/health', healthRoutes);

// Register feature routes here:
// router.use('/users', require('./users'));

module.exports = router;
