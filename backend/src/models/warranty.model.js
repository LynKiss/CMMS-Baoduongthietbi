const { DataTypes, Model } = require("sequelize");
const { WARRANTY_STATUS } = require("../constants/enums");

class Warranty extends Model {}

module.exports = (sequelize) => {
  Warranty.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      assetId: { type: DataTypes.UUID, allowNull: false },
      providerName: { type: DataTypes.STRING(150), allowNull: false },
      contractNumber: { type: DataTypes.STRING(100), allowNull: true },
      startDate: { type: DataTypes.DATEONLY, allowNull: false },
      endDate: { type: DataTypes.DATEONLY, allowNull: false },
      terms: { type: DataTypes.TEXT, allowNull: true },
      status: {
        type: DataTypes.ENUM(...Object.values(WARRANTY_STATUS)),
        allowNull: false,
        defaultValue: WARRANTY_STATUS.ACTIVE,
      },
    },
    {
      sequelize,
      modelName: "Warranty",
      tableName: "warranties",
    }
  );

  return Warranty;
};
