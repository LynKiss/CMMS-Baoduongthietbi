const { DataTypes, Model } = require("sequelize");

class MasterData extends Model {}

module.exports = (sequelize) => {
  MasterData.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      type: { type: DataTypes.STRING(50), allowNull: false },
      code: { type: DataTypes.STRING(50), allowNull: false },
      name: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    {
      sequelize,
      modelName: "MasterData",
      tableName: "master_data",
      indexes: [{ unique: true, fields: ["type", "code"] }],
    }
  );

  return MasterData;
};
