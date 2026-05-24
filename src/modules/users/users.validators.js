'use strict';

const Joi = require('joi');

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*[\p{L}\p{M}]$|^[\p{L}\p{M}]{2,}$/u;

const nameSchema = Joi.string()
  .trim()
  .min(2)
  .max(255)
  .pattern(NAME_PATTERN)
  .messages({
    'string.min': 'Name must be at least 2 characters',
    'string.pattern.base':
      'Name can only contain letters, spaces, dots, hyphens, and apostrophes',
  });

const updateProfile = {
  body: Joi.object({
    name: nameSchema,
    ward: Joi.string().trim().max(100).allow(null, ''),
    sectorNo: Joi.string().trim().max(20).allow(null, ''),
    profilePhoto: Joi.string().trim().min(10).max(512).allow(null, ''),
  }).min(1),
};

const presignProfilePhoto = {
  body: Joi.object({
    contentType: Joi.string()
      .valid('image/jpeg', 'image/png', 'image/webp')
      .default('image/jpeg'),
    fileName: Joi.string().trim().max(255).optional(),
  }),
};

const fcmToken = {
  body: Joi.object({
    token: Joi.string().min(10).required(),
    platform: Joi.string().valid('android', 'ios').required(),
  }),
};

const removeFcmToken = {
  body: Joi.object({
    token: Joi.string().min(10).required(),
  }),
};

const publicProfileParams = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
};

const userIdParams = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
};

const listUsersQuery = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    ward: Joi.string().trim().max(100),
    banned: Joi.string().valid('true', 'false'),
    dateFrom: Joi.date().iso(),
    dateTo: Joi.date().iso().when('dateFrom', {
      is: Joi.exist(),
      then: Joi.date().min(Joi.ref('dateFrom')),
    }),
    search: Joi.string().trim().max(255),
  }),
};

const banUserBody = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
  body: Joi.object({
    reason: Joi.string().trim().min(1).max(500).required(),
  }),
};

module.exports = {
  updateProfile,
  presignProfilePhoto,
  fcmToken,
  removeFcmToken,
  publicProfileParams,
  userIdParams,
  listUsersQuery,
  banUserBody,
};
