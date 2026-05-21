'use strict';

const { validationResult } = require('express-validator');
const response = require('../utils/response');

const validate = (schemas) => [
  ...schemas,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return response.error(
        res,
        'Validation failed',
        422,
        errors.array().map(({ path, msg }) => ({ field: path, message: msg })),
      );
    }
    next();
  },
];

module.exports = validate;
