'use strict';

const AppError = require('../utils/AppError');
const logger = require('../config/logger');
const response = require('../utils/response');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const code = err.code || (statusCode < 500 ? 'CLIENT_ERROR' : 'SERVER_ERROR');
  const message =
    statusCode < 500 || process.env.NODE_ENV !== 'production'
      ? err.message || 'Request failed'
      : 'Internal server error';

  logger.error('Request error', {
    method: req.method,
    url: req.originalUrl,
    statusCode,
    code,
    message: err.message,
    stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
  });

  if (err instanceof AppError) {
    return response.fail(res, message, statusCode, code, err.details);
  }

  return response.fail(
    res,
    message,
    statusCode,
    code,
    process.env.NODE_ENV !== 'production' && err.stack ? [{ stack: err.stack }] : undefined,
  );
};

module.exports = errorHandler;
