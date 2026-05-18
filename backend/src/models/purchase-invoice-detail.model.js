const { DataTypes, Model } = require("sequelize");

class PurchaseInvoiceDetail extends Model {}

module.exports = (sequelize) => {
  PurchaseInvoiceDetail.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      purchaseInvoiceId: { type: DataTypes.UUID, allowNull: false },
      partId: { type: DataTypes.UUID, allowNull: false },
      quantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      unitPrice: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
      totalPrice: { type: DataTypes.DECIMAL(15, 2), allowNull: false },
      quantityReceived: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    },
    {
      sequelize,
      modelName: "PurchaseInvoiceDetail",
      tableName: "purchase_invoice_details",
    }
  );

  return PurchaseInvoiceDetail;
};
