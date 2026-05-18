const { DataTypes, Model } = require("sequelize");

class PurchaseInvoice extends Model {}

module.exports = (sequelize) => {
  PurchaseInvoice.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      invoiceNumber: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      supplierId: { type: DataTypes.UUID, allowNull: false },
      invoiceDate: { type: DataTypes.DATEONLY, allowNull: false },
      expectedDeliveryDate: { type: DataTypes.DATEONLY, allowNull: true },
      actualDeliveryDate: { type: DataTypes.DATEONLY, allowNull: true },
      totalAmount: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0 },
      status: {
        type: DataTypes.ENUM("PENDING", "RECEIVED", "CONFIRMED", "CANCELLED"),
        allowNull: false,
        defaultValue: "PENDING",
      },
      notes: { type: DataTypes.TEXT, allowNull: true },
      confirmedBy: { type: DataTypes.UUID, allowNull: true },
      confirmedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
      sequelize,
      modelName: "PurchaseInvoice",
      tableName: "purchase_invoices",
    }
  );

  return PurchaseInvoice;
};
