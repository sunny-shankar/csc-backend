'use strict';

const { Router } = require('express');
const { sequelize } = require('../models');

const router = Router();

router.get('/', async (req, res) => {
  const start = Date.now();
  let dbStatus = 'ok';

  try {
    await sequelize.authenticate();
  } catch {
    dbStatus = 'error';
  }

  res.status(dbStatus === 'ok' ? 200 : 503).json({
    success: dbStatus === 'ok',
    status: dbStatus === 'ok' ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    responseTime: `${Date.now() - start}ms`,
    services: {
      database: dbStatus,
    },
  });
});

module.exports = router;
