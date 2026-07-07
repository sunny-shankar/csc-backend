'use strict';

const Joi = require('joi');
const { EVENT_STATUSES } = require('../../constants/events');

const optionalCoords = {
  latitude: Joi.number().min(-90).max(90).allow(null),
  longitude: Joi.number().min(-180).max(180).allow(null),
};

const listQuery = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    title: Joi.string().trim().max(255),
    status: Joi.string().valid(...EVENT_STATUSES),
  }),
};

const eventIdParams = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
};

const createEvent = {
  body: Joi.object({
    title: Joi.string().trim().min(3).max(255).required(),
    description: Joi.string().trim().max(5000).allow(null, ''),
    ...optionalCoords,
    imageKeys: Joi.array().items(Joi.string().trim().min(10).max(512)).max(10).default([]),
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

const updateEvent = {
  params: Joi.object({
    id: Joi.string().uuid().required(),
  }),
  body: Joi.object({
    title: Joi.string().trim().min(3).max(255),
    description: Joi.string().trim().max(5000).allow(null, ''),
    ...optionalCoords,
    imageKeys: Joi.array().items(Joi.string().trim().min(10).max(512)).max(10),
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

const presignImage = {
  body: Joi.object({
    contentType: Joi.string()
      .valid('image/jpeg', 'image/png', 'image/webp')
      .default('image/jpeg'),
    fileName: Joi.string().trim().max(255).optional(),
    eventId: Joi.string().uuid().optional(),
  }),
};

module.exports = {
  listQuery,
  eventIdParams,
  createEvent,
  updateEvent,
  presignImage,
};
