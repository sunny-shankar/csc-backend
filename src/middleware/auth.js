'use strict';

const { User } = require('../models');
const AppError = require('../utils/AppError');
const { verifyAccessToken } = require('../utils/jwt');

const extractBearerToken = (req) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7);
};

const jwtVerify = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError('Missing or invalid authorization token', 401, 'UNAUTHORIZED');
    }

    const payload = verifyAccessToken(token);
    const user = await User.findByPk(payload.sub);

    if (!user) {
      throw new AppError('User not found', 401, 'UNAUTHORIZED');
    }

    if (user.isBanned) {
      throw new AppError('Your account has been banned', 403, 'USER_BANNED');
    }

    req.user = user;
    req.auth = payload;
    return next();
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(new AppError('Invalid or expired token', 401, 'UNAUTHORIZED'));
  }
};

const roleGuard = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }
  if (!roles.includes(req.user.role)) {
    return next(new AppError('Insufficient permissions', 403, 'FORBIDDEN'));
  }
  return next();
};

module.exports = { jwtVerify, roleGuard, extractBearerToken };
