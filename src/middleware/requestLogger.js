'use strict';

const morgan = require('morgan');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');

// Attach a unique request ID to every request
const attachRequestId = (req, res, next) => {
  req.id = uuidv4();
  res.setHeader('X-Request-Id', req.id);
  next();
};

const stream = {
  write: (message) => logger.http(message.trim()),
};

const morganFormat = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';

module.exports = [attachRequestId, morgan(morganFormat, { stream })];
