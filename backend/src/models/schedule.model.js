const { DataTypes, Model } = require("sequelize");
const { SCHEDULE_FREQUENCY_UNIT, SCHEDULE_TYPE } = require("../constants/enums");

class Schedule extends Model {}

module.exports = (sequelize) => {
  Schedule.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      assetId: { type: DataTypes.UUID, allowNull: false },
      checklistTemplateId: { type: DataTypes.UUID, allowNull: true },
      title: { type: DataTypes.STRING(150), allowNull: false },
      scheduleType: {
        type: DataTypes.ENUM(...Object.values(SCHEDULE_TYPE)),
        allowNull: false,
      },
      frequencyValue: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
      frequencyUnit: {
        type: DataTypes.ENUM(...Object.values(SCHEDULE_FREQUENCY_UNIT)),
        allowNull: false,
      },
      nextDueDate: { type: DataTypes.DATEONLY, allowNull: true },
      nextDueRunHours: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      autoGenerateWorkOrder: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      lastGeneratedAt: { type: DataTypes.DATE, allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    {
      sequelize,
      modelName: "Schedule",
      tableName: "schedules",
    }
  );

  return Schedule;
};
