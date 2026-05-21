'use strict';

module.exports = (sequelize, DataTypes) => {
  const ReportStatusHistory = sequelize.define(
    'ReportStatusHistory',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      reportId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'report_id',
      },
      oldStatus: {
        type: DataTypes.STRING(20),
        allowNull: true,
        field: 'old_status',
      },
      newStatus: {
        type: DataTypes.STRING(20),
        allowNull: false,
        field: 'new_status',
      },
      changedBy: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'changed_by',
      },
      note: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'report_status_history',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: false,
    },
  );

  ReportStatusHistory.associate = (models) => {
    ReportStatusHistory.belongsTo(models.Report, {
      foreignKey: 'report_id',
      as: 'report',
    });
    ReportStatusHistory.belongsTo(models.User, {
      foreignKey: 'changed_by',
      as: 'changedByUser',
    });
  };

  return ReportStatusHistory;
};
