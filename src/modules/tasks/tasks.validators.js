'use strict';

const Joi = require('joi');
const { TASK_DIFFICULTIES, TASK_STATUSES } = require('../../constants/tasks');

const optionalCoords = {
  latitude: Joi.number().min(-90).max(90).allow(null),
  longitude: Joi.number().min(-180).max(180).allow(null),
};

const listQuery = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    ward: Joi.string().trim().max(100),
    difficulty: Joi.string().valid(...TASK_DIFFICULTIES),
    status: Joi.string().valid(...TASK_STATUSES),
    latitude: Joi.number().min(-90).max(90),
    longitude: Joi.number().min(-180).max(180),
    radius: Joi.number().min(1).max(50000).default(5000),
  }).and('latitude', 'longitude'),
};

const taskIdParams = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
};

const volunteerUserParams = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
    userId: Joi.string().uuid().required(),
  }),
};

const createTask = {
  body: Joi.object({
    title: Joi.string().trim().min(3).max(255).required(),
    description: Joi.string().trim().max(5000).allow(null, ''),
    ward: Joi.string().trim().max(100).required(),
    ...optionalCoords,
    startDate: Joi.date().iso().required(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
    maxVolunteers: Joi.number().integer().min(1).max(500).default(20),
    rewardPoints: Joi.number().integer().min(1).max(10000).optional(),
    difficulty: Joi.string().valid(...TASK_DIFFICULTIES).required(),
  }).custom((value, helpers) => {
    const hasLat = value.latitude != null;
    const hasLng = value.longitude != null;
    if (hasLat !== hasLng) {
      return helpers.error('any.custom', {
        message: 'latitude and longitude must both be set or both omitted',
      });
    }
    return value;
  }),
};

const updateTask = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
  body: Joi.object({
    title: Joi.string().trim().min(3).max(255),
    description: Joi.string().trim().max(5000).allow(null, ''),
    ward: Joi.string().trim().max(100),
    ...optionalCoords,
    startDate: Joi.date().iso(),
    endDate: Joi.date().iso(),
    maxVolunteers: Joi.number().integer().min(1).max(500),
    rewardPoints: Joi.number().integer().min(1).max(10000),
    difficulty: Joi.string().valid(...TASK_DIFFICULTIES),
  })
    .min(1)
    .custom((value, helpers) => {
      const latProvided = value.latitude !== undefined;
      const lngProvided = value.longitude !== undefined;
      if (latProvided !== lngProvided) {
        return helpers.error('any.custom', {
          message: 'latitude and longitude must be updated together',
        });
      }
      if (latProvided) {
        const hasLat = value.latitude != null;
        const hasLng = value.longitude != null;
        if (hasLat !== hasLng) {
          return helpers.error('any.custom', {
            message: 'latitude and longitude must both be set or both cleared',
          });
        }
      }
      return value;
    }),
};

const rejectProof = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
    userId: Joi.string().uuid().required(),
  }),
  body: Joi.object({
    reason: Joi.string().trim().min(3).max(1000).required(),
  }),
};

const presignPhoto = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
  body: Joi.object({
    contentType: Joi.string()
      .valid('image/jpeg', 'image/png', 'image/webp')
      .default('image/jpeg'),
    fileName: Joi.string().trim().max(255).optional(),
  }),
};

module.exports = {
  listQuery,
  taskIdParams,
  volunteerUserParams,
  createTask,
  updateTask,
  rejectProof,
  presignPhoto,
};
