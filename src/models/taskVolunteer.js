'use strict';

module.exports = (sequelize, DataTypes) => {
  const TaskVolunteer = sequelize.define(
    'TaskVolunteer',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      taskId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'task_id',
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id',
      },
      nominatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'nominated_at',
      },
      beforePhotoKey: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'before_photo_key',
      },
      afterPhotoKey: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'after_photo_key',
      },
      proofStatus: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'PENDING',
        field: 'proof_status',
        validate: {
          isIn: [['PENDING', 'APPROVED', 'REJECTED']],
        },
      },
      approvedBy: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'approved_by',
      },
      rejectionReason: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'rejection_reason',
      },
    },
    {
      tableName: 'task_volunteers',
      underscored: true,
      timestamps: false,
    },
  );

  TaskVolunteer.associate = (models) => {
    TaskVolunteer.belongsTo(models.Task, { foreignKey: 'task_id', as: 'task' });
    TaskVolunteer.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    TaskVolunteer.belongsTo(models.User, { foreignKey: 'approved_by', as: 'approver' });
  };

  return TaskVolunteer;
};
