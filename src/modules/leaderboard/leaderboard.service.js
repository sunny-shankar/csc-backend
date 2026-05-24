'use strict';

const { getMonthlyLeaderboard } = require('../../utils/leaderboard');

const getMonthly = async (user, query) => {
  const limit = query.limit || 100;
  const result = await getMonthlyLeaderboard({
    limit,
    userId: user?.id,
  });

  return {
    month: new Date().toISOString().slice(0, 7),
    entries: result.entries,
    ownRank: result.ownRank,
  };
};

const getMonthlyByWard = async (wardId, user, query) => {
  const limit = query.limit || 100;
  const result = await getMonthlyLeaderboard({
    ward: wardId,
    limit,
    userId: user?.id,
  });

  return {
    month: new Date().toISOString().slice(0, 7),
    ward: wardId,
    entries: result.entries,
    ownRank: result.ownRank,
  };
};

module.exports = { getMonthly, getMonthlyByWard };
