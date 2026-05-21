'use strict';

const { createLogger, format, transports } = require('winston');
require('winston-daily-rotate-file');

const { combine, timestamp, errors, json, colorize, printf } = format;

const isProduction = process.env.NODE_ENV === 'production';

// Lazily required to avoid circular dependency (asyncContext → logger → asyncContext)
const injectRequestId = format((info) => {
  const asyncContext = require('../utils/asyncContext');
  const requestId = asyncContext.getRequestId();
  if (requestId) info.requestId = requestId;
  return info;
});

const devFormat = combine(
  injectRequestId(),
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp, stack, requestId, ...meta }) => {
    const rid = requestId ? ` [${requestId}]` : '';
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp}${rid} [${level}]: ${stack || message}${metaStr}`;
  }),
);

const prodFormat = combine(
  injectRequestId(),
  timestamp(),
  errors({ stack: true }),
  json(),
);

const fileTransport = new transports.DailyRotateFile({
  filename: 'logs/app-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '14d',
  level: 'info',
});

const errorFileTransport = new transports.DailyRotateFile({
  filename: 'logs/error-%DATE%.log',
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '30d',
  level: 'error',
});

const logger = createLogger({
  level: process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug'),
  format: isProduction ? prodFormat : devFormat,
  transports: [
    new transports.Console(),
    ...(isProduction ? [fileTransport, errorFileTransport] : []),
  ],
  exitOnError: false,
});

module.exports = logger;
