'use strict';

const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const validateJoi = require('../../middleware/validateJoi');
const { jwtVerify } = require('../../middleware/auth');
const env = require('../../config/env');
const controller = require('./auth.controller');
const validators = require('./auth.validators');

const router = Router();

const otpRateLimiter = rateLimit({
  windowMs: env.auth.otpRateLimitWindowMs,
  max: env.auth.otpRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many OTP requests. Try again later.' },
  },
});

router.post('/send-otp', otpRateLimiter, validateJoi(validators.sendOtp), controller.sendOtp);
router.post('/verify-otp', validateJoi(validators.verifyOtp), controller.verifyOtp);
router.post('/google', validateJoi(validators.oauthToken), controller.verifyGoogle);
router.post('/apple', validateJoi(validators.oauthToken), controller.verifyApple);
router.post('/refresh', validateJoi(validators.refresh), controller.refresh);
router.post('/logout', jwtVerify, controller.logout);

module.exports = router;
