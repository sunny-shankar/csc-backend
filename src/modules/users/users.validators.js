'use strict';

const Joi = require('joi');

const updateProfile = {
  body: Joi.object({
    name: Joi.string().trim().min(1).max(255),
    ward: Joi.string().trim().max(100).allow(null, ''),
    sectorNo: Joi.string().trim().max(20).allow(null, ''),
    profilePhoto: Joi.string().trim().max(2048).allow(null, ''),
  }).min(1),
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
  fcmToken,
  removeFcmToken,
  publicProfileParams,
  userIdParams,
  listUsersQuery,
  banUserBody,
};
