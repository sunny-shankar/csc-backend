'use strict';

const Joi = require('joi');
const { TASK_DIFFICULTIES, TASK_STATUSES } = require('../../constants/tasks');

const listQuery = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    ward: Joi.string().trim().max(100),
    difficulty: Joi.string().valid(...TASK_DIFFICULTIES),
    status: Joi.string().valid(...TASK_STATUSES),
  }),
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
    startDate: Joi.date().iso().required(),
    endDate: Joi.date().iso().min(Joi.ref('startDate')).required(),
    maxVolunteers: Joi.number().integer().min(1).max(500).default(20),
    rewardPoints: Joi.number().integer().min(1).max(10000).optional(),
    difficulty: Joi.string().valid(...TASK_DIFFICULTIES).required(),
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
    startDate: Joi.date().iso(),
    endDate: Joi.date().iso(),
    maxVolunteers: Joi.number().integer().min(1).max(500),
    rewardPoints: Joi.number().integer().min(1).max(10000),
    difficulty: Joi.string().valid(...TASK_DIFFICULTIES),
  }).min(1),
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
