'use strict';

const { User, Report, TaskVolunteer } = require('../models');
const { BADGE_IDS } = require('../constants/badges');
const { awardBadge } = require('./points');

const hasBadge = (user, badgeId) => (user.badgeIds || []).includes(badgeId);

const checkReportBadges = async (userId, { transaction } = {}) => {
  const user = await User.findByPk(userId, { transaction });
  if (!user) return [];

  const awarded = [];
  const reportCount = await Report.count({ where: { submittedBy: userId }, transaction });

  if (reportCount >= 1 && !hasBadge(user, 'FIRST_REPORTER')) {
    await awardBadge(userId, 'FIRST_REPORTER', { transaction });
    awarded.push('FIRST_REPORTER');
  }

  if (reportCount >= 10 && !hasBadge(user, 'ISSUE_HUNTER')) {
    await awardBadge(userId, 'ISSUE_HUNTER', { transaction });
    awarded.push('ISSUE_HUNTER');
  }

  const resolvedCount = await Report.count({
    where: { submittedBy: userId, status: 'RESOLVED' },
    transaction,
  });

  if (resolvedCount >= 50 && !hasBadge(user, 'CITY_GUARDIAN')) {
    await awardBadge(userId, 'CITY_GUARDIAN', { transaction });
    awarded.push('CITY_GUARDIAN');
  }

  return awarded;
};

const checkTaskBadges = async (userId, { transaction } = {}) => {
  const user = await User.findByPk(userId, { transaction });
  if (!user) return [];

  const approvedCount = await TaskVolunteer.count({
    where: { userId, proofStatus: 'APPROVED' },
    transaction,
  });

  if (approvedCount >= 5 && !hasBadge(user, 'COMMUNITY_CHAMPION')) {
    await awardBadge(userId, 'COMMUNITY_CHAMPION', { transaction });
    return ['COMMUNITY_CHAMPION'];
  }

  return [];
};

const checkStreakBadge = async (userId, { transaction } = {}) => {
  const user = await User.findByPk(userId, { transaction });
  if (!user) return [];

  if (user.streakCount >= 30 && !hasBadge(user, 'STREAK_MASTER')) {
    await awardBadge(userId, 'STREAK_MASTER', { transaction });
    return ['STREAK_MASTER'];
  }

  return [];
};

const checkProfileBadge = async () => [];

module.exports = {
  BADGE_IDS,
  checkReportBadges,
  checkTaskBadges,
  checkStreakBadge,
  hasBadge,
};
