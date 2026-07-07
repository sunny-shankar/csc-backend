'use strict';

module.exports = (sequelize, DataTypes) => {
  const EventImage = sequelize.define(
    'EventImage',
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
      imageKey: {
        type: DataTypes.TEXT,
        allowNull: false,
        field: 'image_key',
      },
      sortOrder: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        field: 'sort_order',
      },
    },
    {
      tableName: 'event_images',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: false,
    },
  );

  EventImage.associate = (models) => {
    EventImage.belongsTo(models.Event, { foreignKey: 'event_id', as: 'event' });
  };

  return EventImage;
};
