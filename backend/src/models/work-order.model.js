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
      verifiedAt: { type: DataTypes.DATE, allowNull: true },
      closedAt: { type: DataTypes.DATE, allowNull: true },
      dueDate: { type: DataTypes.DATEONLY, allowNull: true },
      dueRunHours: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      downtimeMinutes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      laborCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      partsCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      totalCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      reworkCount: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      lastRejectedAt: { type: DataTypes.DATE, allowNull: true },
      lastRejectionReason: { type: DataTypes.TEXT, allowNull: true },
      resolutionSummary: { type: DataTypes.TEXT, allowNull: true },
      failureMode: { type: DataTypes.STRING(100), allowNull: true },
      causeCode: { type: DataTypes.STRING(100), allowNull: true },
      remedyCode: { type: DataTypes.STRING(100), allowNull: true },
      downtimeCategory: { type: DataTypes.STRING(100), allowNull: true },
      severity: { type: DataTypes.STRING(40), allowNull: true },
      safetyImpact: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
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
