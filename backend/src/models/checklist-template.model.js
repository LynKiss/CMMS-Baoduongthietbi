const { DataTypes, Model } = require("sequelize");

class ChecklistTemplate extends Model {}

module.exports = (sequelize) => {
  ChecklistTemplate.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      name: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      items: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    {
      sequelize,
      modelName: "ChecklistTemplate",
      tableName: "checklist_templates",
    }
  );

  return ChecklistTemplate;
};
