'use strict';

const { S3Client } = require('@aws-sdk/client-s3');
const env = require('./env');

let client = null;

const isS3Configured = () =>
  Boolean(env.s3.bucket && env.s3.accessKeyId && env.s3.secretAccessKey);

const getS3Client = () => {
  if (!isS3Configured()) {
    return null;
  }

  if (!client) {
    const config = {
      region: env.s3.region,
      credentials: {
        accessKeyId: env.s3.accessKeyId,
        secretAccessKey: env.s3.secretAccessKey,
      },
      // Presigned browser PUTs cannot send SDK checksum headers.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    };

    if (env.s3.endpoint) {
      config.endpoint = env.s3.endpoint;
      config.forcePathStyle = env.s3.forcePathStyle;
    }

    client = new S3Client(config);
  }

  return client;
};

module.exports = { getS3Client, isS3Configured };
