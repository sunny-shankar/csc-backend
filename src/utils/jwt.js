'use strict';

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const signAccessToken = (user) =>
  jwt.sign(
    {
      sub: user.id,
      firebaseUid: user.firebaseUid,
      role: user.role,
      type: 'access',
    },
    env.jwt.secret,
    { expiresIn: env.jwt.accessExpiresIn },
  );

const verifyAccessToken = (token) => {
  const payload = jwt.verify(token, env.jwt.secret);
  if (payload.type !== 'access') {
    throw new Error('Invalid token type');
  }
  return payload;
};

const generateRefreshToken = () => crypto.randomBytes(48).toString('hex');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

module.exports = {
  signAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashToken,
};
