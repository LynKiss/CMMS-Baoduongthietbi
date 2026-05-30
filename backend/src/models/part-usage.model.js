const { DataTypes, Model } = require("sequelize");

class PartUsage extends Model {}

module.exports = (sequelize) => {
  PartUsage.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      workOrderId: { type: DataTypes.UUID, allowNull: false },
      partId: { type: DataTypes.UUID, allowNull: false },
      quantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      returnedQuantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      unitCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      totalCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      notes: { type: DataTypes.TEXT, allowNull: true },
    },
    {
      sequelize,
      modelName: "PartUsage",
      tableName: "part_usages",
    }
  );

  return PartUsage;
};
