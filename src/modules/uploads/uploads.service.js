'use strict';

const s3 = require('../../utils/s3');

const presignUpload = (userId, body) => s3.createPresignedUpload(userId, body);

const confirmUpload = (userId, body) => s3.confirmUpload(userId, body);

const getDownloadUrl = (userId, key) => s3.createPresignedDownload(userId, key);

module.exports = { presignUpload, confirmUpload, getDownloadUrl };
