'use strict';

const { Op } = require('sequelize');
const {
  sequelize,
  Report,
  ReportStatusHistory,
  User,
} = require('../../models');
const AppError = require('../../utils/AppError');
const { generateReportCode } = require('../../utils/reportCode');
const { awardPoints } = require('../../utils/points');
const { checkReportBadges } = require('../../utils/badges');
const { POINT_VALUES, REFERENCE_TYPES } = require('../../constants/points');
const s3 = require('../../utils/s3');
const {
  isValidCategory,
  REPORT_STATUSES,
} = require('../../constants/reportCategories');
const { readTimestamps } = require('../../utils/timestamps');

const DUPLICATE_STATUSES = ['PENDING', 'IN_PROGRESS'];

const parsePagination = (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
};

const attachPhotoUrl = async (report) => {
  const plain = report.toJSON ? report.toJSON() : { ...report };
  plain.photoUrl = await s3.viewUrlForKey(plain.photoKey);
  return plain;
};

const formatReport = async (report, { includeHistory = false, includeSubmitter = false } = {}) => {
  const plain = await attachPhotoUrl(report);
  const { createdAt, updatedAt } = readTimestamps(report);
  plain.createdAt = createdAt;
  plain.updatedAt = updatedAt;
  if (includeSubmitter && report.submitter) {
    plain.submitter = {
      id: report.submitter.id,
      name: report.submitter.name,
      ward: report.submitter.ward,
      phone: report.submitter.phone,
    };
  }
  if (includeHistory && report.statusHistory) {
    plain.statusHistory = report.statusHistory.map((h) => {
      const { createdAt: historyAt } = readTimestamps(h);
      return {
        id: h.id,
        oldStatus: h.oldStatus,
        newStatus: h.newStatus,
        note: h.note,
        changedBy: h.changedBy,
        changedByName: h.changedByUser?.name,
        createdAt: historyAt,
      };
    });
  }
  return plain;
};

const validatePhotoKey = async (photoKey, userId) => {
  if (!s3.isValidReportPhotoKey(photoKey, userId)) {
    throw new AppError('Invalid report photo key', 422, 'VALIDATION_ERROR');
  }
  if (s3.isS3Configured()) {
    const exists = await s3.objectExists(photoKey);
    if (!exists) {
      throw new AppError(
        'Photo not found in storage. Upload and confirm before submitting.',
        422,
        'VALIDATION_ERROR',
      );
    }
  }
};

const findNearbyDuplicate = async (lat, lng, category, transaction) => {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const reports = await Report.findAll({
    where: {
      category,
      status: { [Op.in]: DUPLICATE_STATUSES },
      created_at: { [Op.gte]: sevenDaysAgo },
    },
    transaction,
  });

  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusM = 6371000;
  const latRad = toRad(lat);
  const lngRad = toRad(lng);

  let closest = null;
  let minDistance = Infinity;

  for (const report of reports) {
    const rLat = toRad(parseFloat(report.latitude));
    const rLng = toRad(parseFloat(report.longitude));
    const dLat = rLat - latRad;
    const dLng = rLng - lngRad;
    const a =
      Math.sin(dLat / 2) ** 2
      + Math.cos(latRad) * Math.cos(rLat) * Math.sin(dLng / 2) ** 2;
    const distance = earthRadiusM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    if (distance < 30 && distance < minDistance) {
      minDistance = distance;
      closest = report;
    }
  }

  return closest;
};

const assertReportAccess = (report, user, { adminOk = false } = {}) => {
  if (adminOk && user.role === 'admin') return;
  if (report.submittedBy !== user.id) {
    throw new AppError('Report not found', 404, 'NOT_FOUND');
  }
};

const recordStatusChange = async (
  reportId,
  oldStatus,
  newStatus,
  changedBy,
  note,
  transaction,
) => {
  await ReportStatusHistory.create(
    {
      reportId,
      oldStatus,
      newStatus,
      changedBy,
      note: note || null,
    },
    { transaction },
  );
};

const createReport = async (userId, body) => {
  const {
    category,
    subcategory,
    latitude,
    longitude,
    address,
    photoKey,
    description,
    corroborateDuplicateId,
  } = body;

  if (!isValidCategory(category, subcategory)) {
    throw new AppError('Invalid category or subcategory', 422, 'VALIDATION_ERROR');
  }

  if (category === 'Other' && !description?.trim()) {
    throw new AppError('Description is required for Other category', 422, 'VALIDATION_ERROR');
  }

  await validatePhotoKey(photoKey, userId);

  return sequelize.transaction(async (transaction) => {
    if (!corroborateDuplicateId) {
      const duplicate = await findNearbyDuplicate(
        latitude,
        longitude,
        category,
        transaction,
      );
      if (duplicate) {
        return {
          isDuplicate: true,
          existingReport: await formatReport(duplicate),
        };
      }
    } else {
      const existing = await Report.findByPk(corroborateDuplicateId, { transaction });
      if (!existing) {
        throw new AppError('Referenced duplicate report not found', 404, 'NOT_FOUND');
      }
    }

    const reportCode = await generateReportCode(transaction);
    let pointsAwarded = POINT_VALUES.REPORT_SUBMIT;

    const report = await Report.create(
      {
        reportCode,
        submittedBy: userId,
        category,
        subcategory: subcategory || null,
        latitude,
        longitude,
        address: address || null,
        photoKey,
        description: description || null,
        status: 'PENDING',
        pointsAwarded,
      },
      { transaction },
    );

    await recordStatusChange(report.id, null, 'PENDING', userId, null, transaction);

    await awardPoints(userId, POINT_VALUES.REPORT_SUBMIT, {
      transaction,
      referenceType: REFERENCE_TYPES.REPORT,
      referenceId: report.id,
      description: `Report submitted: ${reportCode}`,
    });

    if (corroborateDuplicateId) {
      pointsAwarded += POINT_VALUES.DUPLICATE_CORROBORATE;
      await awardPoints(userId, POINT_VALUES.DUPLICATE_CORROBORATE, {
        transaction,
        referenceType: REFERENCE_TYPES.DUPLICATE,
        referenceId: corroborateDuplicateId,
        description: 'Corroborated duplicate report',
      });
      await report.update({ pointsAwarded }, { transaction });
    }

    await checkReportBadges(userId, { transaction });

    await report.reload({ transaction });
    return {
      isDuplicate: false,
      report: await formatReport(report),
      pointsAwarded,
    };
  });
};

const buildListWhere = (query, { userId, admin = false } = {}) => {
  const where = {};

  if (!admin && userId) {
    where.submittedBy = userId;
  }

  if (query.status) {
    where.status = query.status;
  }

  if (query.category) {
    where.category = query.category;
  }

  if (query.ward) {
    where['$submitter.ward$'] = query.ward;
  }

  if (query.reporter) {
    where.submittedBy = query.reporter;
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

  return where;
};

const listReports = async (user, query, { admin = false } = {}) => {
  const { page, limit, offset } = parsePagination(query);
  const where = buildListWhere(query, { userId: user.id, admin });

  const needsSubmitter = admin || Boolean(query.ward);
  const include = needsSubmitter
    ? [
        {
          model: User,
          as: 'submitter',
          attributes: ['id', 'name', 'ward', 'phone'],
          required: Boolean(query.ward),
        },
      ]
    : [];

  const findOptions = {
    where,
    include,
    order: [['created_at', 'DESC']],
    limit,
    offset,
  };
  if (include.length > 0) {
    findOptions.distinct = true;
    findOptions.col = 'id';
  }

  const { rows, count } = await Report.findAndCountAll(findOptions);

  const reports = await Promise.all(
    rows.map((r) => formatReport(r, { includeSubmitter: admin })),
  );

  return {
    reports,
    meta: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit) || 0,
    },
  };
};

const getReportById = async (reportId, user) => {
  const report = await Report.findByPk(reportId, {
    include: [
      {
        model: User,
        as: 'submitter',
        attributes: ['id', 'name', 'ward', 'phone'],
      },
      {
        model: ReportStatusHistory,
        as: 'statusHistory',
        separate: true,
        order: [['created_at', 'ASC']],
        include: [
          {
            model: User,
            as: 'changedByUser',
            attributes: ['id', 'name'],
          },
        ],
      },
    ],
  });

  if (!report) {
    throw new AppError('Report not found', 404, 'NOT_FOUND');
  }

  assertReportAccess(report, user, { adminOk: true });

  return formatReport(report, { includeHistory: true, includeSubmitter: true });
};

const statusPointsForTransition = (newStatus) => {
  if (newStatus === 'IN_PROGRESS') return POINT_VALUES.REPORT_IN_PROGRESS;
  if (newStatus === 'RESOLVED') return POINT_VALUES.REPORT_RESOLVED;
  return 0;
};

const updateReportStatus = async (reportId, adminUserId, body) => {
  const { status, note, resolutionNote } = body;

  if (!REPORT_STATUSES.includes(status)) {
    throw new AppError('Invalid status', 422, 'VALIDATION_ERROR');
  }

  return sequelize.transaction(async (transaction) => {
    const report = await Report.findByPk(reportId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!report) {
      throw new AppError('Report not found', 404, 'NOT_FOUND');
    }

    const oldStatus = report.status;
    if (oldStatus === status) {
      return formatReport(report, { includeHistory: false });
    }

    const bonus = statusPointsForTransition(status);
    const updates = {
      status,
      resolutionNote: resolutionNote !== undefined ? resolutionNote : report.resolutionNote,
    };

    if (bonus > 0) {
      updates.pointsAwarded = report.pointsAwarded + bonus;
      await awardPoints(report.submittedBy, bonus, {
        transaction,
        referenceType: REFERENCE_TYPES.REPORT,
        referenceId: report.id,
        description: `Report status updated to ${status}`,
      });
    }

    await report.update(updates, { transaction });
    await recordStatusChange(report.id, oldStatus, status, adminUserId, note, transaction);

    if (status === 'RESOLVED') {
      await checkReportBadges(report.submittedBy, { transaction });
    }

    // FCM push on status change — wired when notifications module is added

    await report.reload({ transaction });
    return formatReport(report);
  });
};

const batchUpdateStatus = async (adminUserId, body) => {
  const { reportIds, status, note, resolutionNote } = body;
  const results = [];

  for (const reportId of reportIds) {
    try {
      const report = await updateReportStatus(reportId, adminUserId, {
        status,
        note,
        resolutionNote,
      });
      results.push({ reportId, success: true, report });
    } catch (err) {
      results.push({
        reportId,
        success: false,
        error: err.message,
        code: err.code || 'SERVER_ERROR',
      });
    }
  }

  return { results };
};

const exportReportsCsv = async (query) => {
  const where = buildListWhere(query, { admin: true });
  const reports = await Report.findAll({
    where,
    include: [
      {
        model: User,
        as: 'submitter',
        attributes: ['name', 'phone', 'ward'],
      },
    ],
    order: [['created_at', 'DESC']],
    limit: 10000,
  });

  const header = [
    'report_code',
    'status',
    'category',
    'subcategory',
    'latitude',
    'longitude',
    'address',
    'description',
    'submitter_name',
    'submitter_phone',
    'submitter_ward',
    'points_awarded',
    'created_at',
  ];

  const escape = (val) => {
    if (val == null) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [header.join(',')];
  for (const r of reports) {
    lines.push(
      [
        r.reportCode,
        r.status,
        r.category,
        r.subcategory,
        r.latitude,
        r.longitude,
        r.address,
        r.description,
        r.submitter?.name,
        r.submitter?.phone,
        r.submitter?.ward,
        r.pointsAwarded,
        r.createdAt?.toISOString(),
      ]
        .map(escape)
        .join(','),
    );
  }

  return lines.join('\n');
};

module.exports = {
  createReport,
  listReports,
  getReportById,
  updateReportStatus,
  batchUpdateStatus,
  exportReportsCsv,
};
