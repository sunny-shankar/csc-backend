'use strict';

const logger = require('../config/logger');
const response = require('../utils/response');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const code = err.status || err.statusCode || 500;
  const message = err.message || 'Internal server error';

  logger.error('Request error', {
    method: req.method,
    url: req.originalUrl,
    code,
    message,
    stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
  });

  // requestId is read from AsyncLocalStorage inside response.error()
  response.error(
    res,
    code < 500 ? message : 'Internal server error',
    code,
    process.env.NODE_ENV !== 'production' && err.stack ? [{ stack: err.stack }] : undefined,
  );
};

module.exports = errorHandler;
