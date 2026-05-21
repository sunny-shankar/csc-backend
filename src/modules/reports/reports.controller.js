'use strict';

const reportsService = require('./reports.service');
const response = require('../../utils/response');

const createReport = async (req, res, next) => {
  try {
    const result = await reportsService.createReport(req.user.id, req.body);
    if (result.isDuplicate) {
      return response.ok(res, result);
    }
    return response.ok(res, result, 201);
  } catch (err) {
    return next(err);
  }
};

const listMine = async (req, res, next) => {
  try {
    const result = await reportsService.listReports(req.user, req.query, { admin: false });
    return response.okPaginated(res, result.reports, result.meta);
  } catch (err) {
    return next(err);
  }
};

const listAll = async (req, res, next) => {
  try {
    const result = await reportsService.listReports(req.user, req.query, { admin: true });
    return response.okPaginated(res, result.reports, result.meta);
  } catch (err) {
    return next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const data = await reportsService.getReportById(req.params.id, req.user);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const data = await reportsService.updateReportStatus(
      req.params.id,
      req.user.id,
      req.body,
    );
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const batchUpdateStatus = async (req, res, next) => {
  try {
    const data = await reportsService.batchUpdateStatus(req.user.id, req.body);
    return response.ok(res, data);
  } catch (err) {
    return next(err);
  }
};

const exportCsv = async (req, res, next) => {
  try {
    const csv = await reportsService.exportReportsCsv(req.query);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="reports-export.csv"');
    return res.status(200).send(csv);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createReport,
  listMine,
  listAll,
  getById,
  updateStatus,
  batchUpdateStatus,
  exportCsv,
};
