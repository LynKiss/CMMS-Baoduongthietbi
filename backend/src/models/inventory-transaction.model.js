const { DataTypes, Model } = require("sequelize");
const { INVENTORY_TRANSACTION_TYPE } = require("../constants/enums");

class InventoryTransaction extends Model {}

module.exports = (sequelize) => {
  InventoryTransaction.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      partId: { type: DataTypes.UUID, allowNull: false },
      workOrderId: { type: DataTypes.UUID, allowNull: true },
      createdById: { type: DataTypes.UUID, allowNull: true },
      type: {
        type: DataTypes.ENUM(...Object.values(INVENTORY_TRANSACTION_TYPE)),
        allowNull: false,
      },
      quantity: { type: DataTypes.INTEGER, allowNull: false },
      unitCost: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
      remarks: { type: DataTypes.TEXT, allowNull: true },
      transactedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "InventoryTransaction",
      tableName: "inventory_transactions",
      updatedAt: false,
    }
  );

  return InventoryTransaction;
};
