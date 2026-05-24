'use strict';

const { TaskVolunteer } = require('../../models');
const AppError = require('../../utils/AppError');

const attachProofPhoto = async (userId, taskId, photoType, key) => {
  const volunteer = await TaskVolunteer.findOne({
    where: { taskId, userId },
  });

  if (!volunteer) {
    throw new AppError('You are not nominated for this task', 403, 'FORBIDDEN');
  }

  if (photoType === 'before') {
    await volunteer.update({ beforePhotoKey: key });
  } else {
    await volunteer.update({ afterPhotoKey: key });
  }

  return volunteer;
};

module.exports = { attachProofPhoto };
