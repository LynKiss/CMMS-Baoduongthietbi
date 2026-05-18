const { DataTypes, Model } = require("sequelize");

class Supplier extends Model {}

module.exports = (sequelize) => {
  Supplier.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      supplierCode: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      name: { type: DataTypes.STRING(150), allowNull: false },
      contactPerson: { type: DataTypes.STRING(120), allowNull: true },
      email: { type: DataTypes.STRING(150), allowNull: true },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      address: { type: DataTypes.TEXT, allowNull: true },
      city: { type: DataTypes.STRING(100), allowNull: true },
      country: { type: DataTypes.STRING(100), allowNull: true },
      taxId: { type: DataTypes.STRING(50), allowNull: true },
      bankAccount: { type: DataTypes.STRING(50), allowNull: true },
      paymentTerms: { type: DataTypes.STRING(100), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
    },
    {
      sequelize,
      modelName: "Supplier",
      tableName: "suppliers",
    }
  );

  return Supplier;
};
