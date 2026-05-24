'use strict';

const asIso = (value) => {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

/**
 * Sequelize returns timestamp columns as created_at/updated_at on plain rows and
 * often omits createdAt/updatedAt accessors. Normalize for API responses.
 */
const readTimestamps = (source) => {
  if (!source) {
    return { createdAt: null, updatedAt: null };
  }

  let created;
  let updated;

  if (typeof source.getDataValue === 'function') {
    created =
      source.getDataValue('created_at') ?? source.getDataValue('createdAt');
    updated =
      source.getDataValue('updated_at') ?? source.getDataValue('updatedAt');
  }

  const plain =
    typeof source.get === 'function' ? source.get({ plain: true }) : source;

  created = created ?? plain.createdAt ?? plain.created_at;
  updated = updated ?? plain.updatedAt ?? plain.updated_at;

  return {
    createdAt: asIso(created),
    updatedAt: asIso(updated),
  };
};

/** Single date field (e.g. nominated_at / nominatedAt). */
const readDate = (source, ...keys) => {
  if (!source) return null;
  const plain =
    typeof source.get === 'function' ? source.get({ plain: true }) : source;
  for (const key of keys) {
    if (plain[key] != null) return asIso(plain[key]);
    if (typeof source.getDataValue === 'function') {
      const v = source.getDataValue(key);
      if (v != null) return asIso(v);
    }
  }
  return null;
};

module.exports = { asIso, readTimestamps, readDate };
