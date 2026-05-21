'use strict';

const { sequelize } = require('../models');

const generateReportCode = async (transaction) => {
  const year = new Date().getFullYear();
  const [rows] = await sequelize.query(
    `SELECT COUNT(*)::int AS seq FROM reports WHERE report_code LIKE :pattern`,
    {
      replacements: { pattern: `CHD-${year}-%` },
      transaction,
    },
  );
  const seq = String((rows[0]?.seq || 0) + 1).padStart(7, '0');
  return `CHD-${year}-${seq}`;
};

module.exports = { generateReportCode };
