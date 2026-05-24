'use strict';

const { readTimestamps } = require('../utils/timestamps');

module.exports = (sequelize, DataTypes) => {
  const Report = sequelize.define(
    'Report',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      reportCode: {
        type: DataTypes.STRING(30),
        allowNull: false,
        unique: true,
        field: 'report_code',
      },
      submittedBy: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'submitted_by',
      },
      category: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      subcategory: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      latitude: {
        type: DataTypes.DECIMAL(9, 6),
        allowNull: false,
      },
      longitude: {
        type: DataTypes.DECIMAL(9, 6),
        allowNull: false,
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      photoKey: {
        type: DataTypes.TEXT,
        allowNull: false,
        field: 'photo_key',
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'PENDING',
        validate: {
          isIn: [['PENDING', 'IN_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED']],
        },
      },
      assignedTo: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'assigned_to',
      },
      resolutionNote: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'resolution_note',
      },
      pointsAwarded: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: 'points_awarded',
      },
    },
    {
      tableName: 'reports',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  );

  Report.prototype.toJSON = function toJSON() {
    const row = this.get({ plain: true });
    const { createdAt, updatedAt } = readTimestamps(row);
    return {
      id: row.id,
      reportCode: row.reportCode,
      submittedBy: row.submittedBy,
      category: row.category,
      subcategory: row.subcategory,
      latitude: parseFloat(row.latitude),
      longitude: parseFloat(row.longitude),
      address: row.address,
      photoKey: row.photoKey,
      photoUrl: row.photoUrl || null,
      description: row.description,
      status: row.status,
      assignedTo: row.assignedTo,
      resolutionNote: row.resolutionNote,
      pointsAwarded: row.pointsAwarded,
      createdAt,
      updatedAt,
      submitter: row.submitter || undefined,
      statusHistory: row.statusHistory || undefined,
    };
  };

  Report.associate = (models) => {
    Report.belongsTo(models.User, {
      foreignKey: 'submitted_by',
      as: 'submitter',
    });
    Report.belongsTo(models.User, {
      foreignKey: 'assigned_to',
      as: 'assignee',
    });
    Report.hasMany(models.ReportStatusHistory, {
      foreignKey: 'report_id',
      as: 'statusHistory',
    });
  };

  return Report;
};
