'use strict';

module.exports = (sequelize, DataTypes) => {
  const Task = sequelize.define(
    'Task',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      ward: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      latitude: {
        type: DataTypes.DECIMAL(9, 6),
        allowNull: true,
      },
      longitude: {
        type: DataTypes.DECIMAL(9, 6),
        allowNull: true,
      },
      startDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        field: 'start_date',
      },
      endDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        field: 'end_date',
      },
      maxVolunteers: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 20,
        field: 'max_volunteers',
      },
      rewardPoints: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'reward_points',
      },
      difficulty: {
        type: DataTypes.STRING(10),
        allowNull: false,
        validate: {
          isIn: [['EASY', 'MEDIUM', 'HIGH']],
        },
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'ACTIVE',
        validate: {
          isIn: [['ACTIVE', 'CLOSED', 'ARCHIVED']],
        },
      },
      createdBy: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'created_by',
      },
    },
    {
      tableName: 'tasks',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  );

  Task.associate = (models) => {
    Task.belongsTo(models.User, { foreignKey: 'created_by', as: 'creator' });
    Task.hasMany(models.TaskVolunteer, { foreignKey: 'task_id', as: 'volunteers' });
  };

  return Task;
};
