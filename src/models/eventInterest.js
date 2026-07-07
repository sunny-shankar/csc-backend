'use strict';

module.exports = (sequelize, DataTypes) => {
  const EventInterest = sequelize.define(
    'EventInterest',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      eventId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'event_id',
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'user_id',
      },
      expressedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'expressed_at',
      },
    },
    {
      tableName: 'event_interests',
      underscored: true,
      timestamps: false,
    },
  );

  EventInterest.associate = (models) => {
    EventInterest.belongsTo(models.Event, { foreignKey: 'event_id', as: 'event' });
    EventInterest.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
  };

  return EventInterest;
};
