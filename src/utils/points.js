'use strict';

const { User } = require('../models');

/**
 * Award points to a user (updates total_points). Full point_transactions ledger in a later sprint.
 */
const awardPoints = async (userId, amount, { transaction } = {}) => {
  if (!amount || amount <= 0) return null;

  const findOpts = { transaction };
  if (transaction) findOpts.lock = transaction.LOCK.UPDATE;
  const user = await User.findByPk(userId, findOpts);
  if (!user) return null;

  const totalPoints = user.totalPoints + amount;
  await user.update({ totalPoints }, { transaction });
  return totalPoints;
};

module.exports = { awardPoints };
