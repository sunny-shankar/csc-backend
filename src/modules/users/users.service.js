'use strict';

const { Op } = require('sequelize');
const { User, FcmToken, Report } = require('../../models');
const AppError = require('../../utils/AppError');
const { awardPoints, hasEarnedReference } = require('../../utils/points');
const { POINT_VALUES, REFERENCE_TYPES } = require('../../constants/points');
const s3 = require('../../utils/s3');

const parsePagination = (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
};

const buildListWhere = (query) => {
  const where = {};

  if (query.ward) {
    where.ward = query.ward;
  }

  if (query.banned === 'true') {
    where.isBanned = true;
  } else if (query.banned === 'false') {
    where.isBanned = false;
  }

  if (query.dateFrom || query.dateTo) {
    where.created_at = {};
    if (query.dateFrom) {
      where.created_at[Op.gte] = new Date(query.dateFrom);
    }
    if (query.dateTo) {
      const end = new Date(query.dateTo);
      end.setHours(23, 59, 59, 999);
      where.created_at[Op.lte] = end;
    }
  }

  if (query.search) {
    const term = `%${query.search.trim()}%`;
    where[Op.or] = [
      { name: { [Op.iLike]: term } },
      { phone: { [Op.iLike]: term } },
    ];
  }

  return where;
};

const withPhotoUrl = async (profile) => ({
  ...profile,
  profilePhotoUrl: await s3.viewUrlForKey(profile.profilePhoto),
});

const validateProfilePhotoKey = async (photoKey, userId) => {
  if (!photoKey) return;
  if (!s3.isValidAvatarKey(photoKey, userId)) {
    throw new AppError('Invalid profile photo key', 422, 'VALIDATION_ERROR');
  }
  if (s3.isS3Configured()) {
    const exists = await s3.objectExists(photoKey);
    if (!exists) {
      throw new AppError(
        'Profile photo not found in storage. Upload and confirm before submitting.',
        422,
        'VALIDATION_ERROR',
      );
    }
  }
};

const presignProfilePhoto = (userId, body) =>
  s3.createPresignedUpload(userId, {
    purpose: 'avatar',
    contentType: body.contentType || 'image/jpeg',
    fileName: body.fileName,
  });

const getMe = async (userId) => {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  return withPhotoUrl(user.toProfileJSON({ includePrivate: true }));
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

  if (updates.profilePhoto) {
    if (s3.isS3Configured()) {
      await s3.confirmUpload(userId, { key: updates.profilePhoto, purpose: 'avatar' });
    } else {
      await validateProfilePhotoKey(updates.profilePhoto, userId);
    }
  }

  updates.lastActiveAt = new Date();
  const wasComplete = User.isProfileComplete(user);
  await user.update(updates);
  await user.reload();

  const isComplete = User.isProfileComplete(user);
  if (!wasComplete && isComplete) {
    const alreadyAwarded = await hasEarnedReference(
      userId,
      REFERENCE_TYPES.PROFILE,
      userId,
    );
    if (!alreadyAwarded) {
      await awardPoints(userId, POINT_VALUES.PROFILE_COMPLETE, {
        referenceType: REFERENCE_TYPES.PROFILE,
        referenceId: userId,
        description: 'Profile completion bonus',
      });
      await user.reload();
    }
  }

  return withPhotoUrl(user.toProfileJSON({ includePrivate: true }));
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

  return withPhotoUrl({
    id: user.id,
    name: user.name,
    ward: user.ward,
    totalPoints: user.totalPoints,
    badgeIds: user.badgeIds || [],
    streakCount: user.streakCount,
    profilePhoto: user.profilePhoto,
  });
};

const listUsers = async (query) => {
  const { page, limit, offset } = parsePagination(query);
  const where = buildListWhere(query);

  const { rows, count } = await User.findAndCountAll({
    where,
    order: [['created_at', 'DESC']],
    limit,
    offset,
  });

  const userIds = rows.map((u) => u.id);
  const countRows =
    userIds.length > 0
      ? await Report.findAll({
          attributes: [
            'submittedBy',
            [Report.sequelize.fn('COUNT', Report.sequelize.col('id')), 'reportCount'],
          ],
          where: { submittedBy: { [Op.in]: userIds } },
          group: ['submitted_by'],
          raw: true,
        })
      : [];
  const countByUser = Object.fromEntries(
    countRows.map((r) => [r.submitted_by, parseInt(r.reportCount, 10)]),
  );

  const users = await Promise.all(
    rows.map((u) => withPhotoUrl(u.toAdminJSON({ reportCount: countByUser[u.id] || 0 }))),
  );

  return {
    users,
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 0,
    },
  };
};

const getUserByIdAdmin = async (userId) => {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');
  const reportCount = await Report.count({ where: { submittedBy: userId } });
  return withPhotoUrl(user.toAdminJSON({ reportCount }));
};

const banUser = async (userId, reason) => {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');

  if (user.role === 'admin') {
    throw new AppError('Cannot ban an admin account', 403, 'FORBIDDEN');
  }

  if (user.isBanned) {
    throw new AppError('User is already banned', 422, 'VALIDATION_ERROR');
  }

  await user.update({
    isBanned: true,
    banReason: reason,
  });

  return user.toAdminJSON({ reportCount: 0 });
};

const unbanUser = async (userId) => {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');

  if (!user.isBanned) {
    throw new AppError('User is not banned', 422, 'VALIDATION_ERROR');
  }

  await user.update({
    isBanned: false,
    banReason: null,
  });

  return user.toAdminJSON({ reportCount: 0 });
};

module.exports = {
  getMe,
  updateProfile,
  presignProfilePhoto,
  upsertFcmToken,
  removeFcmToken,
  getPublicProfile,
  listUsers,
  getUserByIdAdmin,
  banUser,
  unbanUser,
};
