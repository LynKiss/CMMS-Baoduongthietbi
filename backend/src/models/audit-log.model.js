const { DataTypes, Model } = require("sequelize");

class AuditLog extends Model {}

module.exports = (sequelize) => {
  AuditLog.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      actorId: { type: DataTypes.UUID, allowNull: true },
      action: { type: DataTypes.STRING(100), allowNull: false },
      entityType: { type: DataTypes.STRING(100), allowNull: false },
      entityId: { type: DataTypes.STRING(100), allowNull: false },
      beforeData: { type: DataTypes.JSON, allowNull: true },
      afterData: { type: DataTypes.JSON, allowNull: true },
      ipAddress: { type: DataTypes.STRING(64), allowNull: true },
    },
    {
      sequelize,
      modelName: "AuditLog",
      tableName: "audit_logs",
      updatedAt: false,
    }
  );

  return AuditLog;
};
