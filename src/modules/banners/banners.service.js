'use strict';

const { Op } = require('sequelize');
const { Banner } = require('../../models');
const AppError = require('../../utils/AppError');
const s3 = require('../../utils/s3');
const { readTimestamps } = require('../../utils/timestamps');
const { BANNER_STATUSES } = require('../../constants/banners');

const parsePagination = (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
};

const getBannerOrThrow = async (bannerId, { transaction } = {}) => {
  const banner = await Banner.findByPk(bannerId, { transaction });
  if (!banner) {
    throw new AppError('Banner not found', 404, 'NOT_FOUND');
  }
  return banner;
};

const assertBannerVisible = (banner, user) => {
  if (user.role === 'admin') return;
  if (banner.status !== 'ACTIVE') {
    throw new AppError('Banner not found', 404, 'NOT_FOUND');
  }
};

const validateImageKey = async (key, adminUserId, bannerId = null) => {
  if (!s3.isValidBannerImageKey(key, adminUserId, bannerId)) {
    throw new AppError('Invalid or unauthorized image key', 403, 'FORBIDDEN');
  }
  const exists = await s3.objectExists(key);
  if (!exists) {
    throw new AppError('Uploaded image not found in storage', 404, 'NOT_FOUND');
  }
};

const formatBanner = async (banner) => {
  const plain = banner.toJSON ? banner.toJSON() : { ...banner };
  const { createdAt, updatedAt } = readTimestamps(banner);
  const imageUrl = await s3.viewUrlForKey(plain.imageKey ?? plain.image_key);

  return {
    id: plain.id,
    title: plain.title,
    url: plain.url,
    imageKey: plain.imageKey ?? plain.image_key,
    imageUrl,
    sequence: plain.sequence,
    status: plain.status,
    createdAt,
    updatedAt,
  };
};

const listBanners = async (user, query) => {
  const { page, limit, offset } = parsePagination(query);
  const where = {};

  if (user.role !== 'admin') {
    where.status = 'ACTIVE';
  } else if (query.status) {
    where.status = query.status;
  }

  if (query.title) where.title = { [Op.iLike]: `%${query.title}%` };

  const { rows, count } = await Banner.findAndCountAll({
    where,
    order: [['sequence', 'ASC'], ['created_at', 'DESC']],
    limit,
    offset,
  });

  const banners = await Promise.all(rows.map(formatBanner));

  return {
    banners,
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 1,
    },
  };
};

const getBannerById = async (bannerId, user) => {
  const banner = await getBannerOrThrow(bannerId);
  assertBannerVisible(banner, user);
  return formatBanner(banner);
};

const createBanner = async (adminUserId, body) => {
  const { title, url, imageKey, sequence = 0 } = body;

  await validateImageKey(imageKey, adminUserId);

  const banner = await Banner.create({
    title,
    url,
    imageKey,
    sequence,
    status: 'ACTIVE',
    createdBy: adminUserId,
  });

  return formatBanner(banner);
};

const updateBanner = async (bannerId, adminUserId, body) => {
  const banner = await getBannerOrThrow(bannerId);

  const updates = {};
  if (body.title !== undefined) updates.title = body.title;
  if (body.url !== undefined) updates.url = body.url;
  if (body.sequence !== undefined) updates.sequence = body.sequence;

  if (body.imageKey !== undefined) {
    await validateImageKey(body.imageKey, adminUserId, bannerId);
    updates.imageKey = body.imageKey;
  }

  await banner.update(updates);
  return formatBanner(banner);
};

const archiveBanner = async (bannerId) => {
  const banner = await getBannerOrThrow(bannerId);
  await banner.update({ status: 'ARCHIVED' });
  return formatBanner(banner);
};

const activateBanner = async (bannerId) => {
  const banner = await getBannerOrThrow(bannerId);
  await banner.update({ status: 'ACTIVE' });
  return formatBanner(banner);
};

const presignBannerImage = async (adminUserId, body) => {
  return s3.createPresignedUpload(adminUserId, {
    purpose: 'banner',
    contentType: body.contentType,
    fileName: body.fileName,
    bannerId: body.bannerId,
  });
};

module.exports = {
  listBanners,
  getBannerById,
  createBanner,
  updateBanner,
  archiveBanner,
  activateBanner,
  presignBannerImage,
  BANNER_STATUSES,
};
