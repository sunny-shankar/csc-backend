'use strict';

const usersService = require('./users.service');
const response = require('../../utils/response');

const getMe = async (req, res, next) => {
  try {
    const data = await usersService.getMe(req.user.id);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const updateMe = async (req, res, next) => {
  try {
    const data = await usersService.updateProfile(req.user.id, req.body);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const registerFcmToken = async (req, res, next) => {
  try {
    const data = await usersService.upsertFcmToken(req.user.id, req.body);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const removeFcmToken = async (req, res, next) => {
  try {
    const data = await usersService.removeFcmToken(req.user.id, req.body.token);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const getPublicProfile = async (req, res, next) => {
  try {
    const data = await usersService.getPublicProfile(req.params.id);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getMe,
  updateMe,
  registerFcmToken,
  removeFcmToken,
  getPublicProfile,
};
