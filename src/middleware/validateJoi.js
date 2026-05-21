'use strict';

const AppError = require('../utils/AppError');

/**
 * Joi validation middleware factory.
 * @param {{ body?: import('joi').Schema, query?: import('joi').Schema, params?: import('joi').Schema }} schemas
 */
const validateJoi = (schemas) => (req, res, next) => {
  const errors = [];

  for (const source of ['body', 'query', 'params']) {
    const schema = schemas[source];
    if (!schema) continue;

    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      errors.push(
        ...error.details.map((detail) => ({
          field: detail.path.join('.'),
          message: detail.message,
        })),
      );
    } else {
      req[source] = value;
    }
  }

  if (errors.length > 0) {
    return next(
      new AppError('Validation failed', 422, 'VALIDATION_ERROR', errors),
    );
  }

  return next();
};

module.exports = validateJoi;
