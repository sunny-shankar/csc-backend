'use strict';

const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const logger = require('../config/logger');

const { db } = env;

const sequelize = new Sequelize(db.name, db.user, db.password, {
  host: db.host,
  port: db.port,
  dialect: db.dialect,
  pool: db.pool,
  logging: db.logging ? (msg) => logger.debug(msg) : false,
  define: {
    underscored: true,
    timestamps: true,
    paranoid: false, // set true on models that need soft-delete
  },
});

// Auto-import all model files (add your models here)
// Example:
// const User = require('./user')(sequelize, DataTypes);
// sequelize.models.User = User;

module.exports = { sequelize, Sequelize, DataTypes };
