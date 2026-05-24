'use strict';

const { asIso, readTimestamps } = require('../utils/timestamps');

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      firebaseUid: {
        type: DataTypes.STRING(128),
        allowNull: false,
        unique: true,
        field: 'firebase_uid',
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      phone: {
        type: DataTypes.STRING(15),
        allowNull: true,
      },
      ward: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      sectorNo: {
        type: DataTypes.STRING(20),
        allowNull: true,
        field: 'sector_no',
      },
      profilePhoto: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'profile_photo',
      },
      totalPoints: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: 'total_points',
      },
      badgeIds: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
        field: 'badge_ids',
      },
      streakCount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: 'streak_count',
      },
      lastActiveAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: 'last_active_at',
      },
      isBanned: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'is_banned',
      },
      banReason: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'ban_reason',
      },
      role: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'user',
        validate: {
          isIn: [['user', 'admin']],
        },
      },
    },
    {
      tableName: 'users',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  );

  User.prototype.toAdminJSON = function toAdminJSON({ reportCount = 0 } = {}) {
    const { createdAt, updatedAt } = readTimestamps(this);
    return {
      id: this.id,
      name: this.name,
      phone: this.phone,
      ward: this.ward,
      sectorNo: this.sectorNo,
      profilePhoto: this.profilePhoto,
      totalPoints: this.totalPoints,
      badgeIds: this.badgeIds || [],
      streakCount: this.streakCount,
      profileComplete: User.isProfileComplete(this),
      reportCount,
      isBanned: this.isBanned,
      banReason: this.banReason,
      role: this.role,
      lastActiveAt: asIso(this.lastActiveAt),
      createdAt,
      updatedAt,
    };
  };

  User.prototype.toProfileJSON = function toProfileJSON({ includePrivate = false } = {}) {
    const { createdAt, updatedAt } = readTimestamps(this);
    const base = {
      id: this.id,
      name: this.name,
      ward: this.ward,
      sectorNo: this.sectorNo,
      totalPoints: this.totalPoints,
      badgeIds: this.badgeIds || [],
      streakCount: this.streakCount,
      profilePhoto: this.profilePhoto,
      profileComplete: User.isProfileComplete(this),
      createdAt,
    };

    if (includePrivate) {
      return {
        ...base,
        phone: this.phone,
        firebaseUid: this.firebaseUid,
        lastActiveAt: asIso(this.lastActiveAt),
        isBanned: this.isBanned,
        role: this.role,
        updatedAt,
      };
    }

    return base;
  };

  User.isProfileComplete = (user) =>
    Boolean(user.name && user.ward && user.sectorNo);

  User.associate = (models) => {
    User.hasMany(models.FcmToken, { foreignKey: 'user_id', as: 'fcmTokens' });
    User.hasMany(models.RefreshToken, { foreignKey: 'user_id', as: 'refreshTokens' });
    User.hasMany(models.Report, { foreignKey: 'submitted_by', as: 'reports' });
    User.hasMany(models.Task, { foreignKey: 'created_by', as: 'createdTasks' });
    User.hasMany(models.TaskVolunteer, { foreignKey: 'user_id', as: 'taskVolunteers' });
    User.hasMany(models.PointTransaction, { foreignKey: 'user_id', as: 'pointTransactions' });
  };

  return User;
};
