'use strict';

const { Router } = require('express');
const validateJoi = require('../../middleware/validateJoi');
const { jwtVerify, roleGuard } = require('../../middleware/auth');
const controller = require('./tasks.controller');
const validators = require('./tasks.validators');

const router = Router();
const adminOnly = [jwtVerify, roleGuard('admin')];

router.get('/', jwtVerify, validateJoi(validators.listQuery), controller.listTasks);
router.post('/', ...adminOnly, validateJoi(validators.createTask), controller.createTask);

router.get('/:id/volunteers', ...adminOnly, validateJoi(validators.taskIdParams), controller.listVolunteers);
router.patch(
  '/:id/volunteers/:userId/approve',
  ...adminOnly,
  validateJoi(validators.volunteerUserParams),
  controller.approveVolunteer,
);
router.patch(
  '/:id/volunteers/:userId/reject',
  ...adminOnly,
  validateJoi(validators.rejectProof),
  controller.rejectVolunteer,
);

router.post(
  '/:id/before-photo',
  jwtVerify,
  validateJoi(validators.presignPhoto),
  controller.presignBeforePhoto,
);
router.post(
  '/:id/after-photo',
  jwtVerify,
  validateJoi(validators.presignPhoto),
  controller.presignAfterPhoto,
);
router.post('/:id/volunteer', jwtVerify, validateJoi(validators.taskIdParams), controller.volunteer);

router.patch('/:id/archive', ...adminOnly, validateJoi(validators.taskIdParams), controller.archiveTask);
router.patch('/:id', ...adminOnly, validateJoi(validators.updateTask), controller.updateTask);
router.get('/:id', jwtVerify, validateJoi(validators.taskIdParams), controller.getById);

module.exports = router;
