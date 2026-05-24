'use strict';

const s3 = require('../../utils/s3');
const { attachProofPhoto } = require('../tasks/taskProofPhotos');
const { setProfilePhoto } = require('../users/userAvatar');

const presignUpload = (userId, body) => s3.createPresignedUpload(userId, body);

const confirmUpload = async (userId, body) => {
  const data = await s3.confirmUpload(userId, body);

  if (body.purpose === 'task' && body.taskId && body.photoType) {
    await attachProofPhoto(userId, body.taskId, body.photoType, data.key);
  }

  if (body.purpose === 'avatar') {
    await setProfilePhoto(userId, data.key);
  }

  return data;
};

const getDownloadUrl = (userId, key, { isAdmin = false } = {}) =>
  s3.createPresignedDownload(userId, key, { isAdmin });

module.exports = { presignUpload, confirmUpload, getDownloadUrl };
