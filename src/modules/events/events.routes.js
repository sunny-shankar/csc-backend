'use strict';

const { Router } = require('express');
const validateJoi = require('../../middleware/validateJoi');
const { jwtVerify, roleGuard } = require('../../middleware/auth');
const controller = require('./events.controller');
const validators = require('./events.validators');

const router = Router();
const adminOnly = [jwtVerify, roleGuard('admin')];

router.get('/', jwtVerify, validateJoi(validators.listQuery), controller.listEvents);
router.post('/', ...adminOnly, validateJoi(validators.createEvent), controller.createEvent);
router.post('/presign-image', ...adminOnly, validateJoi(validators.presignImage), controller.presignImage);

router.get('/:id/interests', ...adminOnly, validateJoi(validators.eventIdParams), controller.listInterests);
router.post('/:id/interest', jwtVerify, validateJoi(validators.eventIdParams), controller.expressInterest);
router.delete('/:id/interest', jwtVerify, validateJoi(validators.eventIdParams), controller.removeInterest);

router.patch('/:id/archive', ...adminOnly, validateJoi(validators.eventIdParams), controller.archiveEvent);
router.patch('/:id', ...adminOnly, validateJoi(validators.updateEvent), controller.updateEvent);
router.get('/:id', jwtVerify, validateJoi(validators.eventIdParams), controller.getById);

module.exports = router;
