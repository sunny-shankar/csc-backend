'use strict';

const { Router } = require('express');
const validateJoi = require('../../middleware/validateJoi');
const { jwtVerify, roleGuard } = require('../../middleware/auth');
const controller = require('./users.controller');
const validators = require('./users.validators');

const router = Router();
const adminOnly = [jwtVerify, roleGuard('admin')];

router.get('/me', jwtVerify, controller.getMe);
router.post(
  '/me/presign',
  jwtVerify,
  validateJoi(validators.presignProfilePhoto),
  controller.presignProfilePhoto,
);
router.patch('/me', jwtVerify, validateJoi(validators.updateProfile), controller.updateMe);
router.post('/me/fcm-token', jwtVerify, validateJoi(validators.fcmToken), controller.registerFcmToken);
router.delete('/me/fcm-token', jwtVerify, validateJoi(validators.removeFcmToken), controller.removeFcmToken);

router.get('/', ...adminOnly, validateJoi(validators.listUsersQuery), controller.listUsers);
router.patch('/:id/ban', ...adminOnly, validateJoi(validators.banUserBody), controller.banUser);
router.patch('/:id/unban', ...adminOnly, validateJoi(validators.userIdParams), controller.unbanUser);
router.get('/:id/public', jwtVerify, validateJoi(validators.publicProfileParams), controller.getPublicProfile);
router.get('/:id', ...adminOnly, validateJoi(validators.userIdParams), controller.getUserById);

module.exports = router;
