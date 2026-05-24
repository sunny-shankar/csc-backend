'use strict';

const tasksService = require('./tasks.service');
const response = require('../../utils/response');

const listTasks = async (req, res, next) => {
  try {
    const result = await tasksService.listTasks(req.user, req.query);
    return response.okPaginated(res, result.tasks, result.meta);
  } catch (err) {
    return next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const data = await tasksService.getTaskById(req.params.id, req.user);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const createTask = async (req, res, next) => {
  try {
    const data = await tasksService.createTask(req.user.id, req.body);
    return response.ok(res, data, 201);
  } catch (err) {
    return next(err);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const data = await tasksService.updateTask(req.params.id, req.body);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const archiveTask = async (req, res, next) => {
  try {
    const data = await tasksService.archiveTask(req.params.id);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const volunteer = async (req, res, next) => {
  try {
    const data = await tasksService.nominateVolunteer(req.params.id, req.user);
    return response.ok(res, data, 201);
  } catch (err) {
    return next(err);
  }
};

const presignBeforePhoto = async (req, res, next) => {
  try {
    const data = await tasksService.presignTaskPhoto(
      req.params.id,
      req.user.id,
      'before',
      req.body,
    );
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const presignAfterPhoto = async (req, res, next) => {
  try {
    const data = await tasksService.presignTaskPhoto(
      req.params.id,
      req.user.id,
      'after',
      req.body,
    );
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const listVolunteers = async (req, res, next) => {
  try {
    const data = await tasksService.listVolunteers(req.params.id);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const approveVolunteer = async (req, res, next) => {
  try {
    const data = await tasksService.approveProof(req.params.id, req.params.userId, req.user.id);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const rejectVolunteer = async (req, res, next) => {
  try {
    const data = await tasksService.rejectProof(
      req.params.id,
      req.params.userId,
      req.user.id,
      req.body.reason,
    );
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  listTasks,
  getById,
  createTask,
  updateTask,
  archiveTask,
  volunteer,
  presignBeforePhoto,
  presignAfterPhoto,
  listVolunteers,
  approveVolunteer,
  rejectVolunteer,
};
