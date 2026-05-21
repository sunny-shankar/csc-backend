'use strict';

module.exports = (sequelize, DataTypes) => {
  const FcmToken = sequelize.define(
    'FcmToken',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id',
      },
      token: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      platform: {
        type: DataTypes.STRING(10),
        allowNull: false,
        validate: {
          isIn: [['android', 'ios']],
        },
      },
    },
    {
      tableName: 'fcm_tokens',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: false,
    },
  );

  FcmToken.associate = (models) => {
    FcmToken.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  };

  return FcmToken;
};
