'use strict';

const { Router } = require('express');
const { sequelize } = require('../models');
const response = require('../utils/response');
const logger = require('../config/logger');

const router = Router();

router.get('/', async (req, res) => {
  const start = Date.now();
  let dbStatus = 'ok';

  try {
    await sequelize.authenticate();
  } catch (err) {
    dbStatus = 'error';
    logger.error('Health check: DB unreachable', { error: err.message });
  }

  const healthy = dbStatus === 'ok';

  response.ok(
    res,
    {
      status: healthy ? 'healthy' : 'degraded',
      uptime: Math.floor(process.uptime()),
      responseTime: `${Date.now() - start}ms`,
      services: { database: dbStatus },
    },
    healthy ? 200 : 503,
  );
});

module.exports = router;
