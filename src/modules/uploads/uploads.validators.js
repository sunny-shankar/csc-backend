'use strict';

const Joi = require('joi');

const presign = {
  body: Joi.object({
    purpose: Joi.string().valid('avatar', 'report', 'task', 'event').required(),
    contentType: Joi.string()
      .valid('image/jpeg', 'image/png', 'image/webp')
      .default('image/jpeg'),
    fileName: Joi.string().trim().max(255).optional(),
    reportId: Joi.string().uuid().optional(),
    taskId: Joi.string().uuid().optional(),
    eventId: Joi.string().uuid().optional(),
  }),
};

const confirm = {
  body: Joi.object({
    key: Joi.string().trim().min(10).max(512).required(),
    purpose: Joi.string().valid('avatar', 'report', 'task', 'event').required(),
    reportId: Joi.string().uuid().optional(),
    taskId: Joi.string().uuid().when('purpose', {
      is: 'task',
      then: Joi.required(),
      otherwise: Joi.optional(),
    }),
    photoType: Joi.string().valid('before', 'after').when('purpose', {
      is: 'task',
      then: Joi.required(),
    }),
    eventId: Joi.string().uuid().when('purpose', {
      is: 'event',
      then: Joi.optional(),
      otherwise: Joi.forbidden(),
    }),
  }),
};

const downloadUrl = {
  query: Joi.object({
    key: Joi.string().trim().min(10).max(512).required(),
  }),
};

module.exports = { presign, confirm, downloadUrl };
