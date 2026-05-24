'use strict';

const required = ['DB_NAME', 'DB_USER', 'DB_PASSWORD', 'DB_HOST', 'JWT_SECRET'];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required env var: ${key}`);
  }
}

module.exports = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 3000,
  HOST: process.env.HOST || '0.0.0.0',
  db: {
    name: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    dialect: process.env.DB_DIALECT || 'postgres',
    pool: {
      max: parseInt(process.env.DB_POOL_MAX, 10) || 10,
      min: parseInt(process.env.DB_POOL_MIN, 10) || 2,
      acquire: 30000,
      idle: 10000,
    },
    logging: process.env.NODE_ENV !== 'production',
    ssl: process.env.DB_SSL === 'true',
    dialectOptions:
      process.env.DB_SSL === 'true'
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : {},
  },
  corsOrigins: process.env.CORS_ORIGINS || '*',
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 60000,
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  jwt: {
    secret: process.env.JWT_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES || '1h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES || '30d',
  },
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
      : undefined,
    serviceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH
      ? process.env.FIREBASE_SERVICE_ACCOUNT_PATH.trim()
      : undefined,
  },
  auth: {
    devBypass: process.env.AUTH_DEV_BYPASS === 'true',
    otpRateLimitWindowMs: parseInt(process.env.OTP_RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
    otpRateLimitMax: parseInt(process.env.OTP_RATE_LIMIT_MAX, 10) || 10,
  },
  s3: {
    region: process.env.AWS_REGION || 'ap-south-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    bucket: process.env.S3_BUCKET_NAME,
    endpoint: process.env.AWS_ENDPOINT || undefined,
    forcePathStyle:
      process.env.S3_FORCE_PATH_STYLE === 'true' || Boolean(process.env.AWS_ENDPOINT),
    presignUploadExpires: parseInt(process.env.S3_PRESIGN_UPLOAD_EXPIRES, 10) || 900,
    presignDownloadExpires: parseInt(process.env.S3_PRESIGN_DOWNLOAD_EXPIRES, 10) || 3600,
    maxImageBytes: parseInt(process.env.S3_MAX_IMAGE_BYTES, 10) || 4 * 1024 * 1024,
    /** CloudFront or other public CDN base (no trailing slash). Private buckets need this OR presigned URLs. */
    publicBaseUrl:
      process.env.S3_PUBLIC_BASE_URL || process.env.CLOUDFRONT_DOMAIN || undefined,
  },
};
