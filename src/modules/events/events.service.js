'use strict';

const { Op } = require('sequelize');
const {
  sequelize,
  Event,
  EventImage,
  EventInterest,
  User,
} = require('../../models');
const { parseCoordPair } = require('../../utils/geo');
const AppError = require('../../utils/AppError');
const s3 = require('../../utils/s3');
const { readTimestamps, readDate } = require('../../utils/timestamps');
const { EVENT_STATUSES, MAX_EVENT_IMAGES } = require('../../constants/events');

const parsePagination = (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
};

const getEventOrThrow = async (eventId, { transaction, includeImages = false } = {}) => {
  const include = includeImages
    ? [{
        model: EventImage,
        as: 'images',
        separate: true,
        order: [['sort_order', 'ASC']],
      }]
    : [];

  const event = await Event.findByPk(eventId, { transaction, include });
  if (!event) {
    throw new AppError('Event not found', 404, 'NOT_FOUND');
  }
  return event;
};

const assertEventVisible = (event, user) => {
  if (user.role === 'admin') return;
  if (event.status !== 'ACTIVE') {
    throw new AppError('Event not found', 404, 'NOT_FOUND');
  }
};

const validateImageKeys = async (keys, adminUserId, eventId = null) => {
  if (!keys || keys.length === 0) return;
  if (keys.length > MAX_EVENT_IMAGES) {
    throw new AppError(`Maximum ${MAX_EVENT_IMAGES} images allowed`, 422, 'VALIDATION_ERROR');
  }

  const uniqueKeys = [...new Set(keys)];
  if (uniqueKeys.length !== keys.length) {
    throw new AppError('Duplicate image keys are not allowed', 422, 'VALIDATION_ERROR');
  }

  for (const key of keys) {
    if (!s3.isValidEventImageKey(key, adminUserId, eventId)) {
      throw new AppError('Invalid or unauthorized image key', 403, 'FORBIDDEN');
    }
    const exists = await s3.objectExists(key);
    if (!exists) {
      throw new AppError('Uploaded image not found in storage', 404, 'NOT_FOUND');
    }
  }
};

const formatImage = async (image) => {
  const plain = image.toJSON ? image.toJSON() : { ...image };
  const imageUrl = await s3.viewUrlForKey(plain.imageKey ?? plain.image_key);
  return {
    id: plain.id,
    imageKey: plain.imageKey ?? plain.image_key,
    imageUrl,
    sortOrder: plain.sortOrder ?? plain.sort_order ?? 0,
  };
};

const formatInterest = (interest, { includeUser = false } = {}) => {
  const plain = interest.toJSON ? interest.toJSON() : { ...interest };
  const result = {
    id: plain.id,
    eventId: plain.eventId ?? plain.event_id,
    userId: plain.userId ?? plain.user_id,
    expressedAt: readDate(interest, 'expressedAt', 'expressed_at'),
  };

  if (includeUser && interest.user) {
    result.user = {
      id: interest.user.id,
      name: interest.user.name,
      ward: interest.user.ward,
      phone: interest.user.phone,
      sectorNo: interest.user.sectorNo ?? interest.user.sector_no,
    };
  }

  return result;
};

const formatEvent = async (
  event,
  { interestCount = 0, images = null, interested = false } = {},
) => {
  const plain = event.toJSON ? event.toJSON() : { ...event };
  const { createdAt, updatedAt } = readTimestamps(event);

  const latitude =
    plain.latitude != null && plain.latitude !== ''
      ? parseFloat(plain.latitude)
      : null;
  const longitude =
    plain.longitude != null && plain.longitude !== ''
      ? parseFloat(plain.longitude)
      : null;

  let formattedImages = images;
  if (formattedImages === null && event.images) {
    formattedImages = await Promise.all(event.images.map(formatImage));
  } else if (formattedImages === null) {
    formattedImages = [];
  }

  return {
    id: plain.id,
    title: plain.title,
    description: plain.description,
    latitude: Number.isNaN(latitude) ? null : latitude,
    longitude: Number.isNaN(longitude) ? null : longitude,
    status: plain.status,
    images: formattedImages,
    interestCount,
    interested,
    createdAt,
    updatedAt,
  };
};

const attachImages = async (eventId, imageKeys, { transaction } = {}) => {
  if (!imageKeys || imageKeys.length === 0) return;

  await EventImage.bulkCreate(
    imageKeys.map((key, index) => ({
      eventId,
      imageKey: key,
      sortOrder: index,
    })),
    { transaction },
  );
};

const listEvents = async (user, query) => {
  const { page, limit, offset } = parsePagination(query);
  const where = {};

  if (user.role !== 'admin') {
    where.status = 'ACTIVE';
  } else if (query.status) {
    where.status = query.status;
  }

  if (query.title) where.title = { [Op.iLike]: `%${query.title}%` };

  const { rows, count } = await Event.findAndCountAll({
    where,
    order: [['created_at', 'DESC']],
    limit,
    offset,
  });

  const eventIds = rows.map((e) => e.id);
  const interestCounts = eventIds.length
    ? await EventInterest.findAll({
        attributes: [
          'eventId',
          [EventInterest.sequelize.fn('COUNT', EventInterest.sequelize.col('id')), 'count'],
        ],
        where: { eventId: { [Op.in]: eventIds } },
        group: ['eventId'],
        raw: true,
      })
    : [];
  const countMap = Object.fromEntries(
    interestCounts.map((r) => {
      const id = r.eventId ?? r.event_id;
      return [id, parseInt(r.count, 10)];
    }),
  );

  let myInterests = {};
  if (user.role !== 'admin' && eventIds.length) {
    const interests = await EventInterest.findAll({
      where: { eventId: { [Op.in]: eventIds }, userId: user.id },
      attributes: ['eventId'],
      raw: true,
    });
    myInterests = Object.fromEntries(interests.map((i) => [i.eventId ?? i.event_id, true]));
  }

  const events = await Promise.all(
    rows.map((e) =>
      formatEvent(e, {
        interestCount: countMap[e.id] || 0,
        interested: !!myInterests[e.id],
      }),
    ),
  );

  return {
    events,
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 1,
    },
  };
};

const getEventById = async (eventId, user) => {
  const event = await getEventOrThrow(eventId, { includeImages: true });
  assertEventVisible(event, user);

  const interestCount = await EventInterest.count({ where: { eventId } });

  let interested = false;
  if (user.role !== 'admin') {
    interested = !!(await EventInterest.findOne({
      where: { eventId, userId: user.id },
    }));
  }

  return formatEvent(event, { interestCount, interested });
};

const createEvent = async (adminUserId, body) => {
  const { title, description, latitude, longitude, imageKeys = [] } = body;

  const coords = parseCoordPair(latitude, longitude);
  if (coords.error) {
    throw new AppError(coords.error, 422, 'VALIDATION_ERROR');
  }

  await validateImageKeys(imageKeys, adminUserId);

  return sequelize.transaction(async (transaction) => {
    const event = await Event.create(
      {
        title,
        description: description || null,
        latitude: coords.lat,
        longitude: coords.lng,
        status: 'ACTIVE',
        createdBy: adminUserId,
      },
      { transaction },
    );

    await attachImages(event.id, imageKeys, { transaction });

    const created = await getEventOrThrow(event.id, { transaction, includeImages: true });
    return formatEvent(created, { interestCount: 0 });
  });
};

const updateEvent = async (eventId, adminUserId, body) => {
  const event = await getEventOrThrow(eventId);

  const updates = {};
  if (body.title !== undefined) updates.title = body.title;
  if (body.description !== undefined) updates.description = body.description || null;

  if (body.latitude !== undefined || body.longitude !== undefined) {
    const coords = parseCoordPair(body.latitude, body.longitude);
    if (coords.error) {
      throw new AppError(coords.error, 422, 'VALIDATION_ERROR');
    }
    updates.latitude = coords.lat;
    updates.longitude = coords.lng;
  }

  return sequelize.transaction(async (transaction) => {
    if (Object.keys(updates).length) {
      await event.update(updates, { transaction });
    }

    if (body.imageKeys !== undefined) {
      await validateImageKeys(body.imageKeys, adminUserId, eventId);
      await EventImage.destroy({ where: { eventId }, transaction });
      await attachImages(eventId, body.imageKeys, { transaction });
    }

    const updated = await getEventOrThrow(eventId, { transaction, includeImages: true });
    const interestCount = await EventInterest.count({ where: { eventId }, transaction });
    return formatEvent(updated, { interestCount });
  });
};

const archiveEvent = async (eventId) => {
  const event = await getEventOrThrow(eventId);
  await event.update({ status: 'ARCHIVED' });
  const interestCount = await EventInterest.count({ where: { eventId } });
  return formatEvent(event, { interestCount });
};

const expressInterest = async (eventId, user) => {
  const event = await getEventOrThrow(eventId);
  assertEventVisible(event, user);

  if (event.status !== 'ACTIVE') {
    throw new AppError('This event is no longer accepting interest', 422, 'VALIDATION_ERROR');
  }

  const existing = await EventInterest.findOne({
    where: { eventId, userId: user.id },
  });
  if (existing) {
    throw new AppError('You have already expressed interest in this event', 409, 'CONFLICT');
  }

  const interest = await EventInterest.create({
    eventId,
    userId: user.id,
  });

  return formatInterest(interest);
};

const removeInterest = async (eventId, user) => {
  const interest = await EventInterest.findOne({
    where: { eventId, userId: user.id },
  });
  if (!interest) {
    throw new AppError('Interest not found', 404, 'NOT_FOUND');
  }
  await interest.destroy();
  return { removed: true };
};

const listInterests = async (eventId) => {
  await getEventOrThrow(eventId);

  const interests = await EventInterest.findAll({
    where: { eventId },
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'ward', 'phone', 'sectorNo'],
      },
    ],
    order: [['expressed_at', 'ASC']],
  });

  return interests.map((i) => formatInterest(i, { includeUser: true }));
};

const presignEventImage = async (adminUserId, body) => {
  return s3.createPresignedUpload(adminUserId, {
    purpose: 'event',
    contentType: body.contentType,
    fileName: body.fileName,
    eventId: body.eventId,
  });
};

module.exports = {
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  archiveEvent,
  expressInterest,
  removeInterest,
  listInterests,
  presignEventImage,
  EVENT_STATUSES,
};
