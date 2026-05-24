'use strict';

const { User, PointTransaction } = require('../models');

const awardBadge = async (userId, badgeId, { transaction } = {}) => {
  const findOpts = { transaction };
  if (transaction) findOpts.lock = transaction.LOCK.UPDATE;

  const user = await User.findByPk(userId, findOpts);
  if (!user) return null;

  const badgeIds = user.badgeIds || [];
  if (badgeIds.includes(badgeId)) return badgeIds;

  const updated = [...badgeIds, badgeId];
  await user.update({ badgeIds: updated }, { transaction });
  return updated;
};

/**
 * Award points and record a ledger entry.
 */
const awardPoints = async (
  userId,
  amount,
  {
    transaction,
    referenceType = null,
    referenceId = null,
    description = null,
    type = 'EARN',
  } = {},
) => {
  if (!amount || amount <= 0) return null;

  const findOpts = { transaction };
  if (transaction) findOpts.lock = transaction.LOCK.UPDATE;
  const user = await User.findByPk(userId, findOpts);
  if (!user) return null;

  const totalPoints = user.totalPoints + amount;
  await user.update({ totalPoints }, { transaction });

  await PointTransaction.create(
    {
      userId,
      type,
      amount,
      referenceType,
      referenceId,
      description,
      balanceAfter: totalPoints,
    },
    { transaction },
  );

  return { totalPoints, balanceAfter: totalPoints };
};

const hasEarnedReference = async (userId, referenceType, referenceId, { transaction } = {}) => {
  const existing = await PointTransaction.findOne({
    where: { userId, referenceType, referenceId },
    transaction,
  });
  return Boolean(existing);
};

module.exports = { awardPoints, awardBadge, hasEarnedReference };
