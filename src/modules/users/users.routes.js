'use strict';

const { Router } = require('express');
const validateJoi = require('../../middleware/validateJoi');
const { jwtVerify } = require('../../middleware/auth');
const controller = require('./users.controller');
const validators = require('./users.validators');

const router = Router();

router.get('/me', jwtVerify, controller.getMe);
router.patch('/me', jwtVerify, validateJoi(validators.updateProfile), controller.updateMe);
router.post('/me/fcm-token', jwtVerify, validateJoi(validators.fcmToken), controller.registerFcmToken);
router.delete('/me/fcm-token', jwtVerify, validateJoi(validators.removeFcmToken), controller.removeFcmToken);
router.get('/:id/public', jwtVerify, validateJoi(validators.publicProfileParams), controller.getPublicProfile);

module.exports = router;
