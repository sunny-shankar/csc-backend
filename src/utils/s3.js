'use strict';

const { randomUUID } = require('crypto');
const {
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const sharp = require('sharp');
const env = require('../config/env');
const { getS3Client, isS3Configured } = require('../config/aws');
const AppError = require('./AppError');

const CONTENT_TYPE_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const ALLOWED_CONTENT_TYPES = Object.keys(CONTENT_TYPE_EXT);

const requireS3 = () => {
  if (!isS3Configured()) {
    throw new AppError(
      'S3 is not configured. Set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and S3_BUCKET_NAME.',
      503,
      'SERVER_ERROR',
    );
  }
  return getS3Client();
};

const sanitizeFileName = (fileName) => {
  if (!fileName) return null;
  const base = fileName.split(/[/\\]/).pop() || '';
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 100);
  return cleaned || null;
};

const extensionFromContentType = (contentType, fileName) => {
  const fromMime = CONTENT_TYPE_EXT[contentType];
  if (fromMime) return fromMime;

  const safeName = sanitizeFileName(fileName);
  if (safeName && safeName.includes('.')) {
    const ext = safeName.split('.').pop().toLowerCase();
    if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
      return ext === 'jpeg' ? 'jpg' : ext;
    }
  }

  throw new AppError(
    `Unsupported content type. Allowed: ${ALLOWED_CONTENT_TYPES.join(', ')}`,
    422,
    'VALIDATION_ERROR',
  );
};

const buildObjectKey = (purpose, userId, { reportId, taskId, eventId, bannerId }, ext) => {
  const id = randomUUID();

  switch (purpose) {
    case 'avatar':
      return `avatars/${userId}/${id}.${ext}`;
    case 'report': {
      const folder = reportId || `pending/${userId}`;
      return `reports/${folder}/${id}.${ext}`;
    }
    case 'task': {
      if (!taskId) {
        throw new AppError('taskId is required for task uploads', 422, 'VALIDATION_ERROR');
      }
      return `tasks/${taskId}/${userId}/${id}.${ext}`;
    }
    case 'event': {
      const folder = eventId || `pending/${userId}`;
      return `events/${folder}/${id}.${ext}`;
    }
    case 'banner': {
      const folder = bannerId || `pending/${userId}`;
      return `banners/${folder}/${id}.${ext}`;
    }
    default:
      throw new AppError('Invalid upload purpose', 422, 'VALIDATION_ERROR');
  }
};

const assertKeyOwnedByUser = (key, userId, purpose, { reportId, taskId, eventId, bannerId }) => {
  const allowedPrefixes = {
    avatar: `avatars/${userId}/`,
    report: reportId
      ? `reports/${reportId}/`
      : `reports/pending/${userId}/`,
    task: taskId ? `tasks/${taskId}/${userId}/` : null,
    event: eventId
      ? `events/${eventId}/`
      : `events/pending/${userId}/`,
    banner: bannerId
      ? `banners/${bannerId}/`
      : `banners/pending/${userId}/`,
  };

  const prefix = allowedPrefixes[purpose];
  if (!prefix || !key.startsWith(prefix)) {
    throw new AppError('Invalid or unauthorized object key', 403, 'FORBIDDEN');
  }
};

/** CDN URL only — never returns a raw private S3 object URL. */
const publicUrlForKey = (key) => {
  if (!key || !env.s3.publicBaseUrl) return null;
  const base = env.s3.publicBaseUrl.replace(/\/$/, '');
  return `${base}/${key}`;
};

/** Browser-safe URL: CDN when configured, otherwise presigned GET (private bucket). */
const viewUrlForKey = async (key) => {
  if (!key) return null;

  const cdnUrl = publicUrlForKey(key);
  if (cdnUrl) return cdnUrl;

  if (!isS3Configured()) return null;

  const client = requireS3();
  const command = new GetObjectCommand({
    Bucket: env.s3.bucket,
    Key: key,
  });

  return getSignedUrl(client, command, {
    expiresIn: env.s3.presignDownloadExpires,
  });
};

const createPresignedUpload = async (userId, payload) => {
  const client = requireS3();
  const { purpose, contentType, fileName, reportId, taskId, eventId, bannerId } = payload;
  const ext = extensionFromContentType(contentType, fileName);
  const key = buildObjectKey(purpose, userId, { reportId, taskId, eventId, bannerId }, ext);

  const command = new PutObjectCommand({
    Bucket: env.s3.bucket,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: env.s3.presignUploadExpires,
  });

  const viewUrl = await viewUrlForKey(key);

  return {
    uploadUrl,
    key,
    contentType,
    expiresIn: env.s3.presignUploadExpires,
    maxBytes: env.s3.maxImageBytes,
    viewUrl,
    publicUrl: viewUrl,
  };
};

const headObject = async (key) => {
  const client = requireS3();
  try {
    return await client.send(
      new HeadObjectCommand({
        Bucket: env.s3.bucket,
        Key: key,
      }),
    );
  } catch (err) {
    if (err.name === 'NotFound' || err.$metadata?.httpStatusCode === 404) {
      throw new AppError('Uploaded file not found in storage', 404, 'NOT_FOUND');
    }
    throw err;
  }
};

const getObjectBuffer = async (key) => {
  const client = requireS3();
  const response = await client.send(
    new GetObjectCommand({
      Bucket: env.s3.bucket,
      Key: key,
    }),
  );

  const chunks = [];
  for await (const chunk of response.Body) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
};

const putObjectBuffer = async (key, buffer, contentType) => {
  const client = requireS3();
  await client.send(
    new PutObjectCommand({
      Bucket: env.s3.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    }),
  );
};

const stripExifFromBuffer = async (buffer, contentType) => {
  let pipeline = sharp(buffer, { failOn: 'none' }).rotate();

  if (contentType === 'image/jpeg') {
    pipeline = pipeline.jpeg({ quality: 85, mozjpeg: true });
  } else if (contentType === 'image/png') {
    pipeline = pipeline.png();
  } else if (contentType === 'image/webp') {
    pipeline = pipeline.webp({ quality: 85 });
  }

  return pipeline.toBuffer();
};

const confirmUpload = async (userId, { key, purpose, reportId, taskId, eventId, bannerId }) => {
  assertKeyOwnedByUser(key, userId, purpose, { reportId, taskId, eventId, bannerId });

  const head = await headObject(key);

  if (head.ContentLength > env.s3.maxImageBytes) {
    throw new AppError(
      `Image exceeds maximum size of ${env.s3.maxImageBytes} bytes`,
      422,
      'VALIDATION_ERROR',
    );
  }

  const contentType = head.ContentType || 'image/jpeg';
  if (!ALLOWED_CONTENT_TYPES.includes(contentType)) {
    throw new AppError('Invalid image content type', 422, 'VALIDATION_ERROR');
  }

  const original = await getObjectBuffer(key);
  const stripped = await stripExifFromBuffer(original, contentType);
  await putObjectBuffer(key, stripped, contentType);

  const viewUrl = await viewUrlForKey(key);

  return {
    key,
    contentType,
    size: stripped.length,
    viewUrl,
    publicUrl: viewUrl,
  };
};

const canUserAccessKey = (key, userId, { isAdmin = false } = {}) => {
  if (!key || !userId) return false;
  if (key.startsWith(`avatars/${userId}/`)) return true;
  if (key.startsWith(`reports/pending/${userId}/`)) return true;
  if (isAdmin && key.startsWith('reports/')) return true;
  if (isAdmin && key.startsWith('avatars/')) return true;
  if (isAdmin && key.startsWith('tasks/')) return true;
  if (isAdmin && key.startsWith('events/')) return true;
  if (isAdmin && key.startsWith('banners/')) return true;
  if (key.startsWith(`events/pending/${userId}/`)) return true;
  if (key.startsWith(`banners/pending/${userId}/`)) return true;
  if (/^banners\/[0-9a-f-]{36}\//i.test(key)) return true;
  const parts = key.split('/');
  if (parts[0] === 'tasks' && parts[2] === userId) return true;
  if (/^reports\/[0-9a-f-]{36}\//i.test(key)) return true;
  return false;
};

const createPresignedDownload = async (userId, key, { isAdmin = false } = {}) => {
  if (!canUserAccessKey(key, userId, { isAdmin })) {
    throw new AppError('Invalid or unauthorized object key', 403, 'FORBIDDEN');
  }

  await headObject(key);

  const downloadUrl = await viewUrlForKey(key);

  return {
    downloadUrl,
    key,
    expiresIn: env.s3.presignDownloadExpires,
    viewUrl: downloadUrl,
    publicUrl: downloadUrl,
  };
};

const objectExists = (key) => headObject(key).then(() => true).catch((err) => {
  if (err instanceof AppError && err.code === 'NOT_FOUND') return false;
  throw err;
});

const isValidReportPhotoKey = (key, userId) =>
  key.startsWith(`reports/pending/${userId}/`)
  || /^reports\/[0-9a-f-]{36}\//i.test(key);

const isValidAvatarKey = (key, userId) => key.startsWith(`avatars/${userId}/`);

const isValidEventImageKey = (key, userId, eventId = null) => {
  if (eventId) return key.startsWith(`events/${eventId}/`);
  return key.startsWith(`events/pending/${userId}/`);
};

const isValidBannerImageKey = (key, userId, bannerId = null) => {
  if (bannerId) {
    return key.startsWith(`banners/${bannerId}/`)
      || key.startsWith(`banners/pending/${userId}/`);
  }
  return key.startsWith(`banners/pending/${userId}/`);
};

module.exports = {
  ALLOWED_CONTENT_TYPES,
  createPresignedUpload,
  confirmUpload,
  createPresignedDownload,
  objectExists,
  isValidReportPhotoKey,
  isValidAvatarKey,
  isValidEventImageKey,
  isValidBannerImageKey,
  publicUrlForKey,
  viewUrlForKey,
  isS3Configured,
};
