'use strict';

const uploadsService = require('./uploads.service');
const response = require('../../utils/response');

const presign = async (req, res, next) => {
  try {
    const data = await uploadsService.presignUpload(req.user.id, req.body);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const confirm = async (req, res, next) => {
  try {
    const data = await uploadsService.confirmUpload(req.user.id, req.body);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const downloadUrl = async (req, res, next) => {
  try {
    const data = await uploadsService.getDownloadUrl(req.user.id, req.query.key, {
      isAdmin: req.user.role === 'admin',
    });
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

module.exports = { presign, confirm, downloadUrl };
