const { DataTypes, Model } = require("sequelize");

class WorkOrderLog extends Model {}

module.exports = (sequelize) => {
  WorkOrderLog.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      workOrderId: { type: DataTypes.UUID, allowNull: false },
      userId: { type: DataTypes.UUID, allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: false },
      beforeImageUrl: { type: DataTypes.STRING(255), allowNull: true },
      afterImageUrl: { type: DataTypes.STRING(255), allowNull: true },
      loggedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "WorkOrderLog",
      tableName: "work_order_logs",
      updatedAt: false,
    }
  );

  return WorkOrderLog;
};
