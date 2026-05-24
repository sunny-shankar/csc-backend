'use strict';

const { User } = require('../../models');
const AppError = require('../../utils/AppError');

const setProfilePhoto = async (userId, key) => {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError('User not found', 404, 'NOT_FOUND');
  }

  await user.update({ profilePhoto: key, lastActiveAt: new Date() });
  return user;
};

module.exports = { setProfilePhoto };
