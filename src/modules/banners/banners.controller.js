'use strict';

const bannersService = require('./banners.service');
const response = require('../../utils/response');

const listBanners = async (req, res, next) => {
  try {
    const result = await bannersService.listBanners(req.user, req.query);
    return response.okPaginated(res, result.banners, result.meta);
  } catch (err) {
    return next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const data = await bannersService.getBannerById(req.params.id, req.user);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const createBanner = async (req, res, next) => {
  try {
    const data = await bannersService.createBanner(req.user.id, req.body);
    return response.ok(res, data, 201);
  } catch (err) {
    return next(err);
  }
};

const updateBanner = async (req, res, next) => {
  try {
    const data = await bannersService.updateBanner(req.params.id, req.user.id, req.body);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const archiveBanner = async (req, res, next) => {
  try {
    const data = await bannersService.archiveBanner(req.params.id);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const activateBanner = async (req, res, next) => {
  try {
    const data = await bannersService.activateBanner(req.params.id);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const presignImage = async (req, res, next) => {
  try {
    const data = await bannersService.presignBannerImage(req.user.id, req.body);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  listBanners,
  getById,
  createBanner,
  updateBanner,
  archiveBanner,
  activateBanner,
  presignImage,
};
