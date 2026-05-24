'use strict';

const Joi = require('joi');

const monthlyQuery = {
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(100).default(100),
  }),
};

const wardParams = {
  params: Joi.object({
    wardId: Joi.string().trim().min(1).max(100).required(),
  }),
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(100).default(100),
  }),
};

module.exports = { monthlyQuery, wardParams };
