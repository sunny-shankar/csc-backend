'use strict';

const { User, FcmToken } = require('../../models');
const AppError = require('../../utils/AppError');

const getMe = async (userId) => {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  return user.toProfileJSON({ includePrivate: true });
};

const updateProfile = async (userId, payload) => {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');

  const allowed = ['name', 'ward', 'sectorNo', 'profilePhoto'];
  const updates = {};

  for (const key of allowed) {
    if (payload[key] !== undefined) {
      updates[key] = payload[key] === '' ? null : payload[key];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields to update', 422, 'VALIDATION_ERROR');
  }

  updates.lastActiveAt = new Date();
  await user.update(updates);
  await user.reload();

  // Profile completion bonus (+25 pts) is awarded via points module in a later sprint.
  return user.toProfileJSON({ includePrivate: true });
};

const upsertFcmToken = async (userId, { token, platform }) => {
  const [record, created] = await FcmToken.findOrCreate({
    where: { userId, token },
    defaults: { platform },
  });

  if (!created && record.platform !== platform) {
    await record.update({ platform });
  }

  return {
    id: record.id,
    token: record.token,
    platform: record.platform,
  };
};

const removeFcmToken = async (userId, token) => {
  const deleted = await FcmToken.destroy({
    where: { userId, token },
  });

  if (!deleted) {
    throw new AppError('FCM token not found', 404, 'NOT_FOUND');
  }

  return { removed: true };
};

const getPublicProfile = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: [
      'id',
      'name',
      'ward',
      'totalPoints',
      'badgeIds',
      'streakCount',
      'profilePhoto',
      'isBanned',
    ],
  });

  if (!user || user.isBanned) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  return {
    id: user.id,
    name: user.name,
    ward: user.ward,
    totalPoints: user.totalPoints,
    badgeIds: user.badgeIds || [],
    streakCount: user.streakCount,
    profilePhoto: user.profilePhoto,
  };
};

module.exports = {
  getMe,
  updateProfile,
  upsertFcmToken,
  removeFcmToken,
  getPublicProfile,
};
