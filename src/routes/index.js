'use strict';

const { Router } = require('express');
const healthRoutes = require('./health');
const authRoutes = require('../modules/auth/auth.routes');
const usersRoutes = require('../modules/users/users.routes');
const uploadsRoutes = require('../modules/uploads/uploads.routes');
const reportsRoutes = require('../modules/reports/reports.routes');
const tasksRoutes = require('../modules/tasks/tasks.routes');
const pointsRoutes = require('../modules/points/points.routes');
const leaderboardRoutes = require('../modules/leaderboard/leaderboard.routes');
const analyticsRoutes = require('../modules/analytics/analytics.routes');
const eventsRoutes = require('../modules/events/events.routes');
const bannersRoutes = require('../modules/banners/banners.routes');

const router = Router();

router.use('/health', healthRoutes);

const v1 = Router();
v1.use('/auth', authRoutes);
v1.use('/users', usersRoutes);
v1.use('/uploads', uploadsRoutes);
v1.use('/reports', reportsRoutes);
v1.use('/tasks', tasksRoutes);
v1.use('/points', pointsRoutes);
v1.use('/leaderboard', leaderboardRoutes);
v1.use('/analytics', analyticsRoutes);
v1.use('/events', eventsRoutes);
v1.use('/banners', bannersRoutes);
router.use('/v1', v1);

module.exports = router;
