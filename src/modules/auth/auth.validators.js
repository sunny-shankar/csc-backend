'use strict';

const Joi = require('joi');

const phoneSchema = Joi.string()
  .pattern(/^\+91[6-9]\d{9}$/)
  .required()
  .messages({
    'string.pattern.base': 'Phone must be a valid Indian number (+91XXXXXXXXXX)',
  });

const sendOtp = {
  body: Joi.object({
    phone: phoneSchema,
  }),
};

const verifyOtp = {
  body: Joi.object({
    idToken: Joi.string().min(10).required(),
    name: Joi.string().trim().min(1).max(255).optional(),
  }),
};

const oauthToken = {
  body: Joi.object({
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
  sendOtp,
  verifyOtp,
  oauthToken,
  refresh,
};
