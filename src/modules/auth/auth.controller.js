'use strict';

const authService = require('./auth.service');
const response = require('../../utils/response');
const { extractBearerToken } = require('../../middleware/auth');

const verifyOtp = async (req, res, next) => {
  try {
    const result = await authService.verifyOtp(req.body);
    return response.ok(res, {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      refreshToken: result.refreshToken,
      user: result.user,
      isNewUser: result.isNewUser,
    });
  } catch (err) {
    return next(err);
  }
};

const verifyGoogle = async (req, res, next) => {
  try {
    const result = await authService.verifyGoogle(req.body);
    return response.ok(res, {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      refreshToken: result.refreshToken,
      user: result.user,
      isNewUser: result.isNewUser,
    });
  } catch (err) {
    return next(err);
  }
};

const verifyApple = async (req, res, next) => {
  try {
    const result = await authService.verifyApple(req.body);
    return response.ok(res, {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      refreshToken: result.refreshToken,
      user: result.user,
      isNewUser: result.isNewUser,
    });
  } catch (err) {
    return next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const result = await authService.refreshSession(req.body.refreshToken);
    return response.ok(res, {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      refreshToken: result.refreshToken,
      user: result.user,
    });
  } catch (err) {
    return next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    const refreshToken = req.body?.refreshToken;
    const accessToken = extractBearerToken(req);

    const data = await authService.logout(refreshToken, accessToken);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  verifyOtp,
  verifyGoogle,
  verifyApple,
  refresh,
  logout,
};
