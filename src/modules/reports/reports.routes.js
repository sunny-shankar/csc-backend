'use strict';

const { Router } = require('express');
const validateJoi = require('../../middleware/validateJoi');
const { jwtVerify, roleGuard } = require('../../middleware/auth');
const uploadsController = require('../uploads/uploads.controller');
const controller = require('./reports.controller');
const validators = require('./reports.validators');

const router = Router();
const adminOnly = [jwtVerify, roleGuard('admin')];

router.post(
  '/presign',
  jwtVerify,
  validateJoi(validators.presign),
  (req, res, next) => {
    req.body.purpose = 'report';
    return uploadsController.presign(req, res, next);
  },
);

router.post('/', jwtVerify, validateJoi(validators.createReport), controller.createReport);
router.get('/mine', jwtVerify, validateJoi(validators.listQuery), controller.listMine);

router.get('/export', ...adminOnly, validateJoi(validators.listQuery), controller.exportCsv);
router.post(
  '/status/batch',
  ...adminOnly,
  validateJoi(validators.batchStatus),
  controller.batchUpdateStatus,
);
router.get('/', ...adminOnly, validateJoi(validators.listQuery), controller.listAll);

router.patch(
  '/:id/status',
  ...adminOnly,
  validateJoi(validators.updateStatus),
  controller.updateStatus,
);
router.get('/:id', jwtVerify, validateJoi(validators.reportIdParams), controller.getById);

module.exports = router;
