'use strict';

const { Op } = require('sequelize');
const { User, PointTransaction } = require('../models');
const { BADGES } = require('../constants/badges');

const monthStart = (date = new Date()) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));

const getMonthlyLeaderboard = async ({ ward, limit = 100, userId } = {}) => {
  const cappedLimit = Math.min(100, Math.max(1, limit));
  const start = monthStart();

  const rows = await PointTransaction.findAll({
    attributes: [
      'userId',
      [PointTransaction.sequelize.fn('SUM', PointTransaction.sequelize.col('amount')), 'monthPoints'],
    ],
    where: { created_at: { [Op.gte]: start } },
    group: ['user_id'],
    raw: true,
  });

  const userIds = rows.map((r) => r.userId || r.user_id);
  const users = userIds.length
    ? await User.findAll({
        where: {
          id: { [Op.in]: userIds },
          isBanned: false,
          ...(ward ? { ward } : {}),
        },
        attributes: ['id', 'name', 'ward', 'totalPoints', 'badgeIds'],
      })
    : [];

  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));
  const scored = rows
    .map((r) => ({
      userId: r.userId || r.user_id,
      monthPoints: parseInt(r.monthPoints, 10) || 0,
    }))
    .filter((r) => userMap[r.userId])
    .sort((a, b) => b.monthPoints - a.monthPoints);

  const entries = scored.slice(0, cappedLimit).map((entry, index) => ({
    rank: index + 1,
    userId: entry.userId,
    name: userMap[entry.userId].name,
    ward: userMap[entry.userId].ward,
    points: entry.monthPoints,
    badgeIds: userMap[entry.userId].badgeIds || [],
  }));

  let ownRank = null;
  if (userId) {
    const idx = scored.findIndex((e) => e.userId === userId);
    if (idx >= 0) {
      ownRank = {
        rank: idx + 1,
        userId,
        name: userMap[userId]?.name,
        ward: userMap[userId]?.ward,
        points: scored[idx].monthPoints,
        badgeIds: userMap[userId]?.badgeIds || [],
      };
    }
  }

  return { entries, ownRank };
};

const formatBadgeList = (badgeIds = []) =>
  badgeIds.map((id) => BADGES[id]).filter(Boolean);

module.exports = { getMonthlyLeaderboard, formatBadgeList };
