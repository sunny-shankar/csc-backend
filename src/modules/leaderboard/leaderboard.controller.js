'use strict';

const leaderboardService = require('./leaderboard.service');
const response = require('../../utils/response');

const getMonthly = async (req, res, next) => {
  try {
    const data = await leaderboardService.getMonthly(req.user, req.query);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const getMonthlyByWard = async (req, res, next) => {
  try {
    const data = await leaderboardService.getMonthlyByWard(
      req.params.wardId,
      req.user,
      req.query,
    );
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

module.exports = { getMonthly, getMonthlyByWard };
