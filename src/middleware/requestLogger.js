'use strict';

const morgan = require('morgan');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');
const asyncContext = require('../utils/asyncContext');

// Attach requestId (honour upstream header if present) and seed AsyncLocalStorage
const attachRequestId = (req, res, next) => {
  const requestId = req.headers['x-request-id'] || uuidv4();
  req.id = requestId;
  res.setHeader('X-Request-Id', requestId);

  // All async work spawned inside next() — controllers, services, DB calls —
  // will automatically inherit this store without explicit passing.
  asyncContext.run({ requestId }, next);
};

const stream = {
  write: (message) => logger.http(message.trim()),
};

const morganFormat = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';

module.exports = [attachRequestId, morgan(morganFormat, { stream })];
