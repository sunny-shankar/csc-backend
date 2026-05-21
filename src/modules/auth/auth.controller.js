'use strict';

const authService = require('./auth.service');
const response = require('../../utils/response');
const env = require('../../config/env');
const { extractBearerToken } = require('../../middleware/auth');

const setRefreshCookie = (res, refreshToken) => {
  res.cookie(env.jwt.refreshCookieName, refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth',
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie(env.jwt.refreshCookieName, { path: '/api/v1/auth' });
};

const sendOtp = async (req, res, next) => {
  try {
    const data = await authService.sendOtp(req.body);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const verifyOtp = async (req, res, next) => {
  try {
    const result = await authService.verifyOtp(req.body);
    setRefreshCookie(res, result.refreshToken);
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
    setRefreshCookie(res, result.refreshToken);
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
    setRefreshCookie(res, result.refreshToken);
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
    const refreshToken =
      req.cookies?.[env.jwt.refreshCookieName] || req.body.refreshToken;

    const result = await authService.refreshSession(refreshToken);
    setRefreshCookie(res, result.refreshToken);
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
    const refreshToken =
      req.cookies?.[env.jwt.refreshCookieName] || req.body?.refreshToken;
    const accessToken = extractBearerToken(req);

    const data = await authService.logout(refreshToken, accessToken);
    clearRefreshCookie(res);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  sendOtp,
  verifyOtp,
  verifyGoogle,
  verifyApple,
  refresh,
  logout,
};
