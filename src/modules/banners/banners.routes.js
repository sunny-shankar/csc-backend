'use strict';

const { Router } = require('express');
const validateJoi = require('../../middleware/validateJoi');
const { jwtVerify, roleGuard } = require('../../middleware/auth');
const controller = require('./banners.controller');
const validators = require('./banners.validators');

const router = Router();
const adminOnly = [jwtVerify, roleGuard('admin')];

router.get('/', jwtVerify, validateJoi(validators.listQuery), controller.listBanners);
router.post('/', ...adminOnly, validateJoi(validators.createBanner), controller.createBanner);
router.post('/presign-image', ...adminOnly, validateJoi(validators.presignImage), controller.presignImage);

router.patch('/:id/archive', ...adminOnly, validateJoi(validators.bannerIdParams), controller.archiveBanner);
router.patch('/:id/activate', ...adminOnly, validateJoi(validators.bannerIdParams), controller.activateBanner);
router.patch('/:id', ...adminOnly, validateJoi(validators.updateBanner), controller.updateBanner);
router.get('/:id', jwtVerify, validateJoi(validators.bannerIdParams), controller.getById);

module.exports = router;
