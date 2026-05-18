const { DataTypes, Model } = require("sequelize");
const { ATTACHMENT_ENTITY_TYPE } = require("../constants/enums");

class Attachment extends Model {}

module.exports = (sequelize) => {
  Attachment.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      entityType: {
        type: DataTypes.ENUM(...Object.values(ATTACHMENT_ENTITY_TYPE)),
        allowNull: false,
      },
      entityId: { type: DataTypes.UUID, allowNull: false },
      fileName: { type: DataTypes.STRING(255), allowNull: false },
      fileUrl: { type: DataTypes.STRING(255), allowNull: false },
      mimeType: { type: DataTypes.STRING(100), allowNull: true },
      uploadedById: { type: DataTypes.UUID, allowNull: true },
    },
    {
      sequelize,
      modelName: "Attachment",
      tableName: "attachments",
    }
  );

  return Attachment;
};
