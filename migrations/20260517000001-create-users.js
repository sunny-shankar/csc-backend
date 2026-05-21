'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      firebase_uid: {
        type: Sequelize.STRING(128),
        allowNull: false,
        unique: true,
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      phone: {
        type: Sequelize.STRING(15),
        allowNull: true,
      },
      ward: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      sector_no: {
        type: Sequelize.STRING(20),
        allowNull: true,
      },
      profile_photo: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      total_points: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      badge_ids: {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      streak_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      last_active_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      is_banned: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      ban_reason: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      role: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'user',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('NOW()'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('NOW()'),
      },
    });

    await queryInterface.addIndex('users', ['firebase_uid'], {
      name: 'idx_users_firebase_uid',
    });
    await queryInterface.addIndex('users', ['ward'], {
      name: 'idx_users_ward',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
  },
};
