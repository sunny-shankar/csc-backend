'use strict';

const { Router } = require('express');
const validateJoi = require('../../middleware/validateJoi');
const { jwtVerify } = require('../../middleware/auth');
const controller = require('./uploads.controller');
const validators = require('./uploads.validators');

const router = Router();

router.post('/presign', jwtVerify, validateJoi(validators.presign), controller.presign);
router.post('/confirm', jwtVerify, validateJoi(validators.confirm), controller.confirm);
router.get('/download-url', jwtVerify, validateJoi(validators.downloadUrl), controller.downloadUrl);

module.exports = router;
