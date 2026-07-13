'use strict';

const Joi = require('joi');
const { BANNER_STATUSES } = require('../../constants/banners');

const listQuery = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    title: Joi.string().trim().max(255),
    status: Joi.string().valid(...BANNER_STATUSES),
  }),
};

const bannerIdParams = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
};

const createBanner = {
  body: Joi.object({
    title: Joi.string().trim().min(1).max(255).required(),
    url: Joi.string().trim().uri({ scheme: ['http', 'https'] }).max(2048).required(),
    imageKey: Joi.string().trim().min(10).max(512).required(),
    sequence: Joi.number().integer().min(0).max(9999).default(0),
  }),
};

const updateBanner = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
  body: Joi.object({
    title: Joi.string().trim().min(1).max(255),
    url: Joi.string().trim().uri({ scheme: ['http', 'https'] }).max(2048),
    imageKey: Joi.string().trim().min(10).max(512),
    sequence: Joi.number().integer().min(0).max(9999),
  }).min(1),
};

const presignImage = {
  body: Joi.object({
    contentType: Joi.string()
      .valid('image/jpeg', 'image/png', 'image/webp')
      .default('image/jpeg'),
    fileName: Joi.string().trim().max(255).optional(),
    bannerId: Joi.string().uuid().optional(),
  }),
};

module.exports = {
  listQuery,
  bannerIdParams,
  createBanner,
  updateBanner,
  presignImage,
};
