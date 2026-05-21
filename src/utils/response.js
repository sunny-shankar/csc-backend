'use strict';

const asyncContext = require('./asyncContext');

const build = (res, httpCode, payload) => {
  const requestId = asyncContext.getRequestId();
  return res.status(httpCode).json({
    success: payload.success,
    code: httpCode,
    requestId,
    timestamp: new Date().toISOString(),
    ...payload,
  });
};

/**
 * Send a successful response.
 * @param {import('express').Response} res
 * @param {object}  data      - The response payload
 * @param {number}  [code=200]
 * @param {string}  [message]
 */
const ok = (res, data = null, code = 200, message) =>
  build(res, code, { success: true, ...(message && { message }), data });

/**
 * Paginated success: { success, data, meta: { page, limit, total, totalPages } }
 */
const okPaginated = (res, data, meta, code = 200) =>
  build(res, code, { success: true, data, meta });

/**
 * Send an error response.
 * @param {import('express').Response} res
 * @param {string}  message
 * @param {number}  [code=500]
 * @param {Array}   [errors]  - Field-level validation errors
 */
const error = (res, message = 'Internal server error', code = 500, errors) =>
  build(res, code, { success: false, message, ...(errors && { errors }) });

/**
 * PRD-standard error envelope: { success: false, error: { code, message } }
 */
const fail = (res, message, httpCode = 500, errorCode = 'SERVER_ERROR', details) =>
  build(res, httpCode, {
    success: false,
    error: { code: errorCode, message },
    ...(details && { errors: details }),
  });

module.exports = { ok, okPaginated, error, fail };
