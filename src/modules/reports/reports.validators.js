'use strict';

const Joi = require('joi');
const { REPORT_STATUSES, CATEGORY_TAXONOMY } = require('../../constants/reportCategories');

const categories = Object.keys(CATEGORY_TAXONOMY);

const presign = {
  body: Joi.object({
    contentType: Joi.string()
      .valid('image/jpeg', 'image/png', 'image/webp')
      .default('image/jpeg'),
    fileName: Joi.string().trim().max(255).optional(),
    reportId: Joi.string().uuid().optional(),
  }),
};

const createReport = {
  body: Joi.object({
    category: Joi.string().valid(...categories).required(),
    subcategory: Joi.string().trim().max(100).when('category', {
      is: 'Other',
      then: Joi.optional().allow(null, ''),
      otherwise: Joi.required(),
    }),
    latitude: Joi.number().min(-90).max(90).required(),
    longitude: Joi.number().min(-180).max(180).required(),
    address: Joi.string().trim().max(1000).allow(null, ''),
    photoKey: Joi.string().trim().min(10).max(512).required(),
    description: Joi.string().trim().max(2000).allow(null, ''),
    corroborateDuplicateId: Joi.string().uuid().optional(),
  }),
};

const listQuery = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    status: Joi.string().valid(...REPORT_STATUSES),
    category: Joi.string().valid(...categories),
    code: Joi.string().trim().max(100),
    reporter: Joi.string().uuid(),
    dateFrom: Joi.date().iso(),
    dateTo: Joi.date().iso().when('dateFrom', {
      is: Joi.exist(),
      then: Joi.date().min(Joi.ref('dateFrom')),
    }),
  }),
};

const reportIdParams = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
};

const updateStatus = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
  body: Joi.object({
    status: Joi.string().valid(...REPORT_STATUSES).required(),
    note: Joi.string().trim().max(1000).allow(null, ''),
    resolutionNote: Joi.string().trim().max(2000).allow(null, ''),
  }),
};

const batchStatus = {
  body: Joi.object({
    reportIds: Joi.array().items(Joi.string().uuid()).min(1).max(50).required(),
    status: Joi.string().valid(...REPORT_STATUSES).required(),
    note: Joi.string().trim().max(1000).allow(null, ''),
    resolutionNote: Joi.string().trim().max(2000).allow(null, ''),
  }),
};

module.exports = {
  presign,
  createReport,
  listQuery,
  reportIdParams,
  updateStatus,
  batchStatus,
};
