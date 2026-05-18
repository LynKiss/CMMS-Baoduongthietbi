const { DataTypes, Model } = require("sequelize");
const { ASSET_STATUS } = require("../constants/enums");

class Asset extends Model {}

module.exports = (sequelize) => {
  Asset.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      assetCode: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(150), allowNull: false },
      serialNumber: { type: DataTypes.STRING(100), allowNull: true, unique: true },
      equipmentType: { type: DataTypes.STRING(100), allowNull: false },
      location: { type: DataTypes.STRING(150), allowNull: false },
      manufacturer: { type: DataTypes.STRING(120), allowNull: true },
      model: { type: DataTypes.STRING(120), allowNull: true },
      installedAt: { type: DataTypes.DATEONLY, allowNull: false },
      status: {
        type: DataTypes.ENUM(...Object.values(ASSET_STATUS)),
        allowNull: false,
        defaultValue: ASSET_STATUS.ACTIVE,
      },
      runHours: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      criticalityScore: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      replacementCost: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
    },
    {
      sequelize,
      modelName: "Asset",
      tableName: "assets",
    }
  );

  return Asset;
};
