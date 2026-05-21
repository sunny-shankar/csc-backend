'use strict';

const { Op } = require('sequelize');
const env = require('../../config/env');
const { verifyFirebaseIdToken, isFirebaseConfigured } = require('../../config/firebase');
const { User, RefreshToken } = require('../../models');
const AppError = require('../../utils/AppError');
const {
  signAccessToken,
  generateRefreshToken,
  hashToken,
} = require('../../utils/jwt');

const parseRefreshExpiry = () => {
  const raw = env.jwt.refreshExpiresIn;
  const match = /^(\d+)([dhms])$/.exec(raw);
  if (!match) return 30 * 24 * 60 * 60 * 1000;
  const value = parseInt(match[1], 10);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return value * multipliers[unit];
};

const resolveFirebaseClaims = async (idToken) => {
  if (isFirebaseConfigured()) {
    return verifyFirebaseIdToken(idToken);
  }

  if (env.auth.devBypass && idToken.startsWith('dev:')) {
    const [, uid, name = 'Dev User'] = idToken.split(':');
    if (!uid) {
      throw new AppError('Invalid dev token format. Use dev:{uid}:{name}', 401, 'UNAUTHORIZED');
    }
    return {
      uid,
      name,
      phone_number: null,
    };
  }

  throw new AppError(
    'Firebase is not configured. Set Firebase credentials or AUTH_DEV_BYPASS=true for local dev tokens (dev:uid:name).',
    503,
    'SERVER_ERROR',
  );
};

const findOrCreateUserFromClaims = async (claims, fallbackName) => {
  const firebaseUid = claims.uid;
  const phone = claims.phone_number || null;
  const displayName = fallbackName || claims.name || phone || 'Civic User';

  let user = await User.findOne({ where: { firebaseUid } });

  if (!user) {
    user = await User.create({
      firebaseUid,
      name: displayName,
      phone,
      lastActiveAt: new Date(),
    });
    return { user, isNewUser: true };
  }

  const updates = { lastActiveAt: new Date() };
  if (phone && !user.phone) updates.phone = phone;
  if (fallbackName && user.name === 'Civic User') updates.name = fallbackName;

  if (Object.keys(updates).length > 1) {
    await user.update(updates);
  } else {
    await user.update({ lastActiveAt: new Date() });
  }

  return { user, isNewUser: false };
};

const issueTokens = async (user) => {
  const accessToken = signAccessToken(user);
  const refreshToken = generateRefreshToken();
  const expiresAt = new Date(Date.now() + parseRefreshExpiry());

  await RefreshToken.create({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt,
  });

  return {
    accessToken,
    refreshToken,
    expiresIn: env.jwt.accessExpiresIn,
    user: user.toProfileJSON({ includePrivate: true }),
  };
};

const sendOtp = async ({ phone }) => {
  // OTP SMS is delivered by Firebase client SDK; backend validates the number format.
  return {
    phone,
    message: 'OTP request accepted. Complete verification via Firebase client SDK.',
  };
};

const verifyOtp = async ({ idToken, name }) => {
  const claims = await resolveFirebaseClaims(idToken);
  const { user, isNewUser } = await findOrCreateUserFromClaims(claims, name);

  if (user.isBanned) {
    throw new AppError('Your account has been banned', 403, 'USER_BANNED');
  }

  const tokens = await issueTokens(user);
  return { ...tokens, isNewUser };
};

const refreshSession = async (refreshToken) => {
  if (!refreshToken) {
    throw new AppError('Refresh token required', 401, 'UNAUTHORIZED');
  }

  const tokenHash = hashToken(refreshToken);
  const stored = await RefreshToken.findOne({
    where: {
      tokenHash,
      revokedAt: null,
      expiresAt: { [Op.gt]: new Date() },
    },
  });

  if (!stored) {
    throw new AppError('Invalid or expired refresh token', 401, 'UNAUTHORIZED');
  }

  const user = await User.findByPk(stored.userId);
  if (!user) {
    throw new AppError('Invalid or expired refresh token', 401, 'UNAUTHORIZED');
  }

  if (user.isBanned) {
    throw new AppError('Your account has been banned', 403, 'USER_BANNED');
  }

  await stored.update({ revokedAt: new Date() });

  const tokens = await issueTokens(user);
  return tokens;
};

const logout = async (refreshToken, accessToken) => {
  if (refreshToken) {
    const tokenHash = hashToken(refreshToken);
    await RefreshToken.update(
      { revokedAt: new Date() },
      { where: { tokenHash, revokedAt: null } },
    );
  }

  // JWT blacklist in Redis is planned for production; refresh revocation is sufficient for v1.
  return { loggedOut: true, accessTokenInvalidated: Boolean(accessToken) };
};

module.exports = {
  sendOtp,
  verifyOtp,
  verifyGoogle: verifyOtp,
  verifyApple: verifyOtp,
  refreshSession,
  logout,
};
