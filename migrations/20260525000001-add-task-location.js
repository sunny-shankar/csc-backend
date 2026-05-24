'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('tasks', 'latitude', {
      type: Sequelize.DECIMAL(9, 6),
      allowNull: true,
    });
    await queryInterface.addColumn('tasks', 'longitude', {
      type: Sequelize.DECIMAL(9, 6),
      allowNull: true,
    });
    await queryInterface.addIndex('tasks', ['latitude', 'longitude'], {
      name: 'idx_tasks_location',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('tasks', 'idx_tasks_location');
    await queryInterface.removeColumn('tasks', 'longitude');
    await queryInterface.removeColumn('tasks', 'latitude');
  },
};
