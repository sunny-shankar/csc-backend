'use strict';

const eventsService = require('./events.service');
const response = require('../../utils/response');

const listEvents = async (req, res, next) => {
  try {
    const result = await eventsService.listEvents(req.user, req.query);
    return response.okPaginated(res, result.events, result.meta);
  } catch (err) {
    return next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const data = await eventsService.getEventById(req.params.id, req.user);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const createEvent = async (req, res, next) => {
  try {
    const data = await eventsService.createEvent(req.user.id, req.body);
    return response.ok(res, data, 201);
  } catch (err) {
    return next(err);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    const data = await eventsService.updateEvent(req.params.id, req.user.id, req.body);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const archiveEvent = async (req, res, next) => {
  try {
    const data = await eventsService.archiveEvent(req.params.id);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const expressInterest = async (req, res, next) => {
  try {
    const data = await eventsService.expressInterest(req.params.id, req.user);
    return response.ok(res, data, 201);
  } catch (err) {
    return next(err);
  }
};

const removeInterest = async (req, res, next) => {
  try {
    const data = await eventsService.removeInterest(req.params.id, req.user);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const listInterests = async (req, res, next) => {
  try {
    const data = await eventsService.listInterests(req.params.id);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const presignImage = async (req, res, next) => {
  try {
    const data = await eventsService.presignEventImage(req.user.id, req.body);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  listEvents,
  getById,
  createEvent,
  updateEvent,
  archiveEvent,
  expressInterest,
  removeInterest,
  listInterests,
  presignImage,
};
