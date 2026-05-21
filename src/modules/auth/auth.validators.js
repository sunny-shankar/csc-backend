'use strict';

const Joi = require('joi');

const phoneSchema = Joi.string()
  .pattern(/^(\+91[6-9]\d{9}|91[6-9]\d{9}|[6-9]\d{9})$/)
  .required()
  .messages({
    'string.pattern.base': 'Phone must be a valid Indian number (+91XXXXXXXXXX)',
  });

const verifyOtp = {
  body: Joi.object({
    phone: phoneSchema,
    idToken: Joi.string().min(10).required(),
    name: Joi.string().trim().min(1).max(255).optional(),
  }),
};

const oauthToken = {
  body: Joi.object({
    phone: phoneSchema,
    idToken: Joi.string().min(10).required(),
    name: Joi.string().trim().min(1).max(255).optional(),
  }),
};

const refresh = {
  body: Joi.object({
    refreshToken: Joi.string().min(10).optional(),
  }),
};

module.exports = {
  verifyOtp,
  oauthToken,
  refresh,
};
