const { DataTypes, Model } = require("sequelize");

class Notification extends Model {}

module.exports = (sequelize) => {
  Notification.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      recipientId: { type: DataTypes.UUID, allowNull: false },
      actorId: { type: DataTypes.UUID, allowNull: true },
      type: { type: DataTypes.STRING(80), allowNull: false },
      title: { type: DataTypes.STRING(180), allowNull: false },
      content: { type: DataTypes.TEXT, allowNull: false },
      entityType: { type: DataTypes.STRING(80), allowNull: true },
      entityId: { type: DataTypes.STRING(80), allowNull: true },
      metadata: { type: DataTypes.JSON, allowNull: true },
      isRead: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      readAt: { type: DataTypes.DATE, allowNull: true },
      sentAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "Notification",
      tableName: "notifications",
      createdAt: false,
      updatedAt: false,
    }
  );

  return Notification;
};
