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

module.exports = {
  updateProfile,
  fcmToken,
  removeFcmToken,
  publicProfileParams,
};
