const { DataTypes, Model } = require("sequelize");
const { WORK_ORDER_STATUS, WORK_ORDER_TYPE } = require("../constants/enums");

class WorkOrder extends Model {}

module.exports = (sequelize) => {
  WorkOrder.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      workOrderCode: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      assetId: { type: DataTypes.UUID, allowNull: false },
      ticketId: { type: DataTypes.UUID, allowNull: true },
      scheduleId: { type: DataTypes.UUID, allowNull: true },
      technicianId: { type: DataTypes.UUID, allowNull: true },
      type: {
        type: DataTypes.ENUM(...Object.values(WORK_ORDER_TYPE)),
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM(...Object.values(WORK_ORDER_STATUS)),
        allowNull: false,
        defaultValue: WORK_ORDER_STATUS.OPEN,
      },
      title: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      startedAt: { type: DataTypes.DATE, allowNull: true },
      completedAt: { type: DataTypes.DATE, allowNull: true },
      downtimeMinutes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      laborCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      partsCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      totalCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      resolutionSummary: { type: DataTypes.TEXT, allowNull: true },
      checklistSnapshot: { type: DataTypes.JSON, allowNull: true },
    },
    {
      sequelize,
      modelName: "WorkOrder",
      tableName: "work_orders",
    }
  );

  return WorkOrder;
};
