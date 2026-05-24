'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('point_transactions', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      type: {
        type: Sequelize.STRING(10),
        allowNull: false,
        defaultValue: 'EARN',
      },
      amount: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      reference_type: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      reference_id: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      balance_after: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('NOW()'),
      },
    });

    await queryInterface.addIndex('point_transactions', ['user_id'], {
      name: 'idx_points_user_id',
    });
    await queryInterface.addIndex('point_transactions', ['created_at'], {
      name: 'idx_points_created_at',
    });
    await queryInterface.addIndex('point_transactions', ['reference_type', 'reference_id'], {
      name: 'idx_points_reference',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('point_transactions');
  },
};
