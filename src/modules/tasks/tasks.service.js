'use strict';

const { Op } = require('sequelize');
const {
  sequelize,
  Task,
  TaskVolunteer,
  User,
} = require('../../models');
const { withinRadiusLiteral, parseCoordPair } = require('../../utils/geo');
const AppError = require('../../utils/AppError');
const s3 = require('../../utils/s3');
const { awardPoints } = require('../../utils/points');
const { checkTaskBadges } = require('../../utils/badges');
const { REFERENCE_TYPES } = require('../../constants/points');
const {
  TASK_STATUSES,
  TASK_DIFFICULTIES,
  PROOF_STATUSES,
  AFTER_PHOTO_WINDOW_HOURS,
} = require('../../constants/tasks');
const { DEFAULT_TASK_REWARD_BY_DIFFICULTY } = require('../../constants/points');
const { readTimestamps, readDate } = require('../../utils/timestamps');

const parsePagination = (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
};

const parseDateOnly = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const datePart = String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return null;
  const d = new Date(`${datePart}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
};

const endOfDayUtc = (dateOnly) => {
  const d = parseDateOnly(dateOnly);
  if (!d) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));
};

const isAfterPhotoWindowOpen = (task) => {
  const end = endOfDayUtc(task.endDate);
  if (!end) return false;
  const deadline = new Date(end.getTime() + AFTER_PHOTO_WINDOW_HOURS * 60 * 60 * 1000);
  const now = new Date();
  return now <= deadline;
};

const isBeforePhotoAllowed = (task) => {
  if (task.status !== 'ACTIVE') return false;
  const end = endOfDayUtc(task.endDate);
  return !end || new Date() <= end;
};

const formatVolunteer = async (volunteer, { includeUser = false } = {}) => {
  const plain = volunteer.toJSON ? volunteer.toJSON() : { ...volunteer };
  plain.nominatedAt = readDate(volunteer, 'nominatedAt', 'nominated_at');
  const [beforePhotoUrl, afterPhotoUrl] = await Promise.all([
    s3.viewUrlForKey(plain.beforePhotoKey),
    s3.viewUrlForKey(plain.afterPhotoKey),
  ]);
  plain.beforePhotoUrl = beforePhotoUrl;
  plain.afterPhotoUrl = afterPhotoUrl;

  if (includeUser && volunteer.user) {
    plain.user = {
      id: volunteer.user.id,
      name: volunteer.user.name,
      ward: volunteer.user.ward,
      phone: volunteer.user.phone,
    };
  }

  return plain;
};

const formatTask = async (task, { volunteerCount = 0, userVolunteer = null } = {}) => {
  const plain = task.toJSON ? task.toJSON() : { ...task };
  const { createdAt, updatedAt } = readTimestamps(task);

  let myNomination = null;
  if (userVolunteer) {
    const [beforePhotoUrl, afterPhotoUrl] = await Promise.all([
      s3.viewUrlForKey(userVolunteer.beforePhotoKey),
      s3.viewUrlForKey(userVolunteer.afterPhotoKey),
    ]);
    myNomination = {
      id: userVolunteer.id,
      proofStatus: userVolunteer.proofStatus,
      beforePhotoKey: userVolunteer.beforePhotoKey,
      afterPhotoKey: userVolunteer.afterPhotoKey,
      beforePhotoUrl,
      afterPhotoUrl,
      nominatedAt: readDate(userVolunteer, 'nominatedAt', 'nominated_at'),
      rejectionReason: userVolunteer.rejectionReason,
    };
  }

  const latitude =
    plain.latitude != null && plain.latitude !== ''
      ? parseFloat(plain.latitude)
      : null;
  const longitude =
    plain.longitude != null && plain.longitude !== ''
      ? parseFloat(plain.longitude)
      : null;

  return {
    id: plain.id,
    title: plain.title,
    description: plain.description,
    ward: plain.ward,
    latitude: Number.isNaN(latitude) ? null : latitude,
    longitude: Number.isNaN(longitude) ? null : longitude,
    startDate: plain.startDate,
    endDate: plain.endDate,
    maxVolunteers: plain.maxVolunteers,
    rewardPoints: plain.rewardPoints,
    difficulty: plain.difficulty,
    status: plain.status,
    createdBy: plain.createdBy,
    volunteerCount,
    slotsRemaining: Math.max(0, plain.maxVolunteers - volunteerCount),
    createdAt,
    updatedAt,
    myNomination,
  };
};

const getTaskOrThrow = async (taskId, { transaction } = {}) => {
  const task = await Task.findByPk(taskId, { transaction });
  if (!task) throw new AppError('Task not found', 404, 'NOT_FOUND');
  return task;
};

const countVolunteers = (taskId, { transaction } = {}) =>
  TaskVolunteer.count({ where: { taskId }, transaction });

const getUserVolunteer = (taskId, userId) =>
  TaskVolunteer.findOne({ where: { taskId, userId } });

const assertVolunteerAccess = async (taskId, userId) => {
  const volunteer = await getUserVolunteer(taskId, userId);
  if (!volunteer) {
    throw new AppError('You are not nominated for this task', 403, 'FORBIDDEN');
  }
  return volunteer;
};

const listTasks = async (user, query) => {
  const { page, limit, offset } = parsePagination(query);
  const where = {};

  if (user.role !== 'admin') {
    where.status = 'ACTIVE';
  } else if (query.status) {
    where.status = query.status;
  }

  if (query.ward) where.ward = query.ward;
  if (query.difficulty) where.difficulty = query.difficulty;

  const hasRadiusFilter =
    query.latitude !== undefined
    && query.latitude !== ''
    && query.longitude !== undefined
    && query.longitude !== '';

  if (hasRadiusFilter) {
    const lat = parseFloat(query.latitude);
    const lng = parseFloat(query.longitude);
    const radiusM = parseFloat(query.radius) || 5000;
    if (
      Number.isNaN(lat)
      || Number.isNaN(lng)
      || lat < -90
      || lat > 90
      || lng < -180
      || lng > 180
    ) {
      throw new AppError('Invalid latitude, longitude, or radius', 422, 'VALIDATION_ERROR');
    }
    if (Number.isNaN(radiusM) || radiusM < 1 || radiusM > 50000) {
      throw new AppError('Radius must be between 1 and 50000 meters', 422, 'VALIDATION_ERROR');
    }
    where[Op.and] = [
      ...(where[Op.and] || []),
      withinRadiusLiteral(sequelize, { lat, lng, radiusM }),
    ];
  }

  const { rows, count } = await Task.findAndCountAll({
    where,
    order: [['start_date', 'ASC'], ['created_at', 'DESC']],
    limit,
    offset,
  });

  const taskIds = rows.map((t) => t.id);
  const volunteerCounts = taskIds.length
    ? await TaskVolunteer.findAll({
        attributes: [
          'taskId',
          [TaskVolunteer.sequelize.fn('COUNT', TaskVolunteer.sequelize.col('id')), 'count'],
        ],
        where: { taskId: { [Op.in]: taskIds } },
        group: ['taskId'],
        raw: true,
      })
    : [];
  const countMap = Object.fromEntries(
    volunteerCounts.map((r) => {
      const id = r.taskId ?? r.task_id;
      return [id, parseInt(r.count, 10)];
    }),
  );

  const myVolunteers = taskIds.length
    ? await TaskVolunteer.findAll({
        where: { taskId: { [Op.in]: taskIds }, userId: user.id },
      })
    : [];
  const myMap = Object.fromEntries(myVolunteers.map((v) => [v.taskId, v]));

  const tasks = await Promise.all(
    rows.map((t) =>
      formatTask(t, {
        volunteerCount: countMap[t.id] ?? 0,
        userVolunteer: myMap[t.id] || null,
      }),
    ),
  );

  return {
    tasks,
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 0,
    },
  };
};

const getTaskById = async (taskId, user) => {
  const task = await getTaskOrThrow(taskId);
  const volunteerCount = await countVolunteers(taskId);
  const userVolunteer = await getUserVolunteer(taskId, user.id);
  return formatTask(task, { volunteerCount, userVolunteer });
};

const createTask = async (adminUserId, body) => {
  const {
    title,
    description,
    ward,
    latitude,
    longitude,
    startDate,
    endDate,
    maxVolunteers,
    rewardPoints,
    difficulty,
  } = body;

  const coords = parseCoordPair(latitude, longitude);
  if (coords.error) {
    throw new AppError(coords.error, 422, 'VALIDATION_ERROR');
  }

  if (!TASK_DIFFICULTIES.includes(difficulty)) {
    throw new AppError('Invalid difficulty', 422, 'VALIDATION_ERROR');
  }

  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  if (!start || !end || end < start) {
    throw new AppError('Invalid start or end date', 422, 'VALIDATION_ERROR');
  }

  const points = rewardPoints ?? DEFAULT_TASK_REWARD_BY_DIFFICULTY[difficulty];

  const task = await Task.create({
    title,
    description: description || null,
    ward,
    latitude: coords.lat,
    longitude: coords.lng,
    startDate,
    endDate,
    maxVolunteers: maxVolunteers ?? 20,
    rewardPoints: points,
    difficulty,
    status: 'ACTIVE',
    createdBy: adminUserId,
  });

  return formatTask(task, { volunteerCount: 0, userVolunteer: null });
};

const updateTask = async (taskId, body) => {
  const task = await getTaskOrThrow(taskId);

  const allowed = [
    'title',
    'description',
    'ward',
    'latitude',
    'longitude',
    'startDate',
    'endDate',
    'maxVolunteers',
    'rewardPoints',
    'difficulty',
  ];
  const updates = {};

  for (const key of allowed) {
    if (body[key] !== undefined) {
      updates[key] = body[key] === '' ? null : body[key];
    }
  }

  if (body.latitude !== undefined || body.longitude !== undefined) {
    const coords = parseCoordPair(
      body.latitude !== undefined ? body.latitude : null,
      body.longitude !== undefined ? body.longitude : null,
    );
    if (coords.error) {
      throw new AppError(coords.error, 422, 'VALIDATION_ERROR');
    }
    updates.latitude = coords.lat;
    updates.longitude = coords.lng;
  }

  if (updates.difficulty && !TASK_DIFFICULTIES.includes(updates.difficulty)) {
    throw new AppError('Invalid difficulty', 422, 'VALIDATION_ERROR');
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields to update', 422, 'VALIDATION_ERROR');
  }

  await task.update(updates);
  const volunteerCount = await countVolunteers(taskId);
  return formatTask(task, { volunteerCount, userVolunteer: null });
};

const archiveTask = async (taskId) => {
  const task = await getTaskOrThrow(taskId);
  if (task.status === 'ARCHIVED') {
    throw new AppError('Task is already archived', 422, 'VALIDATION_ERROR');
  }
  await task.update({ status: 'ARCHIVED' });
  const volunteerCount = await countVolunteers(taskId);
  return formatTask(task, { volunteerCount, userVolunteer: null });
};

const nominateVolunteer = async (taskId, user) => {
  if (user.isBanned) {
    throw new AppError('Your account is banned', 403, 'USER_BANNED');
  }

  if (!User.isProfileComplete(user)) {
    throw new AppError(
      'Complete your profile (name, ward, sector) before volunteering',
      409,
      'PROFILE_INCOMPLETE',
    );
  }

  const task = await getTaskOrThrow(taskId);

  if (task.status !== 'ACTIVE') {
    throw new AppError('Task is not open for volunteers', 422, 'VALIDATION_ERROR');
  }

  const existing = await getUserVolunteer(taskId, user.id);
  if (existing) {
    throw new AppError('You are already nominated for this task', 422, 'VALIDATION_ERROR');
  }

  const volunteerCount = await countVolunteers(taskId);
  if (volunteerCount >= task.maxVolunteers) {
    throw new AppError('No volunteer slots remaining', 409, 'SLOTS_FULL');
  }

  const volunteer = await TaskVolunteer.create({
    taskId,
    userId: user.id,
    proofStatus: 'PENDING',
  });

  return formatVolunteer(volunteer);
};

const presignTaskPhoto = async (taskId, userId, photoType, { contentType, fileName } = {}) => {
  const task = await getTaskOrThrow(taskId);
  const volunteer = await assertVolunteerAccess(taskId, userId);

  if (volunteer.proofStatus === 'APPROVED') {
    throw new AppError('Proof already approved', 422, 'VALIDATION_ERROR');
  }

  if (photoType === 'before') {
    if (!isBeforePhotoAllowed(task)) {
      throw new AppError('Before photo upload is not allowed for this task', 422, 'VALIDATION_ERROR');
    }
  } else if (!isAfterPhotoWindowOpen(task)) {
    throw new AppError(
      `After photo can only be uploaded within ${AFTER_PHOTO_WINDOW_HOURS} hours after the task end date`,
      422,
      'VALIDATION_ERROR',
    );
  }

  return s3.createPresignedUpload(userId, {
    purpose: 'task',
    contentType: contentType || 'image/jpeg',
    fileName,
    taskId,
  });
};

const listVolunteers = async (taskId) => {
  await getTaskOrThrow(taskId);

  const volunteers = await TaskVolunteer.findAll({
    where: { taskId },
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'ward', 'phone'],
      },
    ],
    order: [['nominated_at', 'ASC']],
  });

  return Promise.all(volunteers.map((v) => formatVolunteer(v, { includeUser: true })));
};

const approveProof = async (taskId, volunteerUserId, adminUserId) => {
  return sequelize.transaction(async (transaction) => {
    const task = await getTaskOrThrow(taskId, { transaction });
    const volunteer = await TaskVolunteer.findOne({
      where: { taskId, userId: volunteerUserId },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!volunteer) {
      throw new AppError('Volunteer not found for this task', 404, 'NOT_FOUND');
    }

    if (volunteer.proofStatus === 'APPROVED') {
      throw new AppError('Proof already approved', 422, 'VALIDATION_ERROR');
    }

    if (!volunteer.beforePhotoKey || !volunteer.afterPhotoKey) {
      throw new AppError('Before and after photos are required', 422, 'VALIDATION_ERROR');
    }

    if (s3.isS3Configured()) {
      const beforeExists = await s3.objectExists(volunteer.beforePhotoKey);
      const afterExists = await s3.objectExists(volunteer.afterPhotoKey);
      if (!beforeExists || !afterExists) {
        throw new AppError('Proof photos not found in storage', 422, 'VALIDATION_ERROR');
      }
    }

    await volunteer.update(
      {
        proofStatus: 'APPROVED',
        approvedBy: adminUserId,
        rejectionReason: null,
      },
      { transaction },
    );

    const pointsResult = await awardPoints(volunteer.userId, task.rewardPoints, {
      transaction,
      referenceType: REFERENCE_TYPES.TASK,
      referenceId: task.id,
      description: `Volunteer task approved: ${task.title}`,
    });

    const newBadges = await checkTaskBadges(volunteer.userId, { transaction });

    return {
      volunteer: await formatVolunteer(volunteer),
      pointsAwarded: task.rewardPoints,
      balanceAfter: pointsResult?.balanceAfter,
      newBadges,
    };
  });
};

const rejectProof = async (taskId, volunteerUserId, adminUserId, reason) => {
  const volunteer = await TaskVolunteer.findOne({
    where: { taskId, userId: volunteerUserId },
  });

  if (!volunteer) {
    throw new AppError('Volunteer not found for this task', 404, 'NOT_FOUND');
  }

  if (volunteer.proofStatus === 'APPROVED') {
    throw new AppError('Cannot reject an approved proof', 422, 'VALIDATION_ERROR');
  }

  await volunteer.update({
    proofStatus: 'REJECTED',
    approvedBy: adminUserId,
    rejectionReason: reason,
  });

  return formatVolunteer(volunteer);
};

module.exports = {
  listTasks,
  getTaskById,
  createTask,
  updateTask,
  archiveTask,
  nominateVolunteer,
  presignTaskPhoto,
  listVolunteers,
  approveProof,
  rejectProof,
  TASK_STATUSES,
  PROOF_STATUSES,
};
