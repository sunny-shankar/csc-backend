'use strict';

const { User, PointTransaction } = require('../../models');
const { BADGES } = require('../../constants/badges');
const { formatBadgeList } = require('../../utils/leaderboard');
const AppError = require('../../utils/AppError');
const { readTimestamps } = require('../../utils/timestamps');

const parsePagination = (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
};

const getBalance = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: ['id', 'totalPoints', 'badgeIds', 'streakCount'],
  });
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');

  const badgeIds = user.badgeIds || [];
  return {
    totalPoints: user.totalPoints,
    streakCount: user.streakCount,
    badgeIds,
    badges: formatBadgeList(badgeIds),
  };
};

const listMine = async (userId, query) => {
  const { page, limit, offset } = parsePagination(query);

  const { rows, count } = await PointTransaction.findAndCountAll({
    where: { userId },
    order: [['created_at', 'DESC']],
    limit,
    offset,
  });

  return {
    transactions: rows.map((t) => {
      const { createdAt } = readTimestamps(t);
      return {
        id: t.id,
        type: t.type,
        amount: t.amount,
        referenceType: t.referenceType,
        referenceId: t.referenceId,
        description: t.description,
        balanceAfter: t.balanceAfter,
        createdAt,
      };
    }),
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 0,
    },
  };
};

module.exports = { getBalance, listMine, BADGES };
