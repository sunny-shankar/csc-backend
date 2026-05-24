'use strict';

const analyticsService = require('./analytics.service');
const response = require('../../utils/response');

const getDashboard = async (req, res, next) => {
  try {
    const data = await analyticsService.getDashboardStats();
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDashboard,
};
