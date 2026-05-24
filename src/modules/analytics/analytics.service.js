'use strict';

const { sequelize, Report, User, Task } = require('../../models');

const countGrouped = async (model, column) => {
  const rows = await model.findAll({
    attributes: [column, [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
    group: [column],
    raw: true,
  });

  return Object.fromEntries(
    rows.map((row) => [row[column], parseInt(row.count, 10) || 0]),
  );
};

const getDashboardStats = async () => {
  const [totalReports, byStatus, byCategory, totalUsers, activeTasks] = await Promise.all([
    Report.count(),
    countGrouped(Report, 'status'),
    countGrouped(Report, 'category'),
    User.count(),
    Task.count({ where: { status: 'ACTIVE' } }),
  ]);

  const resolved = byStatus.RESOLVED || 0;
  const pending = byStatus.PENDING || 0;

  return {
    reports: {
      total: totalReports,
      pending,
      resolved,
      resolvedRate: totalReports ? Math.round((resolved / totalReports) * 1000) / 10 : 0,
      byStatus,
      byCategory,
    },
    users: { total: totalUsers },
    tasks: { active: activeTasks },
  };
};

module.exports = {
  getDashboardStats,
};
