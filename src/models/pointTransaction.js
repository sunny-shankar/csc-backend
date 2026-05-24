'use strict';

module.exports = (sequelize, DataTypes) => {
  const PointTransaction = sequelize.define(
    'PointTransaction',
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
      type: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: 'EARN',
      },
      amount: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      referenceType: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: 'reference_type',
      },
      referenceId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'reference_id',
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      balanceAfter: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'balance_after',
      },
    },
    {
      tableName: 'point_transactions',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: false,
    },
  );

  PointTransaction.associate = (models) => {
    PointTransaction.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  };

  return PointTransaction;
};
