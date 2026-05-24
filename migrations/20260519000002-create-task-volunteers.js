'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('task_volunteers', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      task_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'tasks', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      nominated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('NOW()'),
      },
      before_photo_key: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      after_photo_key: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      proof_status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'PENDING',
      },
      approved_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      rejection_reason: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
    });

    await queryInterface.addConstraint('task_volunteers', {
      fields: ['task_id', 'user_id'],
      type: 'unique',
      name: 'task_volunteers_task_id_user_id_unique',
    });

    await queryInterface.addIndex('task_volunteers', ['task_id'], {
      name: 'idx_task_volunteers_task_id',
    });
    await queryInterface.addIndex('task_volunteers', ['user_id'], {
      name: 'idx_task_volunteers_user_id',
    });
    await queryInterface.addIndex('task_volunteers', ['proof_status'], {
      name: 'idx_task_volunteers_proof_status',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('task_volunteers');
  },
};
