'use strict';

const pointsService = require('./points.service');
const response = require('../../utils/response');

const getBalance = async (req, res, next) => {
  try {
    const data = await pointsService.getBalance(req.user.id);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const listMine = async (req, res, next) => {
  try {
    const result = await pointsService.listMine(req.user.id, req.query);
    return response.okPaginated(res, result.transactions, result.meta);
  } catch (err) {
    return next(err);
  }
};

module.exports = { getBalance, listMine };
