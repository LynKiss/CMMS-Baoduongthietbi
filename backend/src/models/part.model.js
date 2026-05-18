const { DataTypes, Model } = require("sequelize");

class Part extends Model {}

module.exports = (sequelize) => {
  Part.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      partCode: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(150), allowNull: false },
      unit: { type: DataTypes.STRING(30), allowNull: false },
      supplierId: { type: DataTypes.UUID, allowNull: true },
      stockOnHand: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      reorderPoint: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      averageUnitCost: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      location: { type: DataTypes.STRING(100), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    {
      sequelize,
      modelName: "Part",
      tableName: "parts",
    }
  );

  return Part;
};
