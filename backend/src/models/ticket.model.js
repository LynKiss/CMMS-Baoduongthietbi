const { DataTypes, Model } = require("sequelize");
const { TICKET_PRIORITY, TICKET_STATUS } = require("../constants/enums");

class Ticket extends Model {}

module.exports = (sequelize) => {
  Ticket.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      ticketCode: { type: DataTypes.STRING(50), allowNull: false, unique: true },
      assetId: { type: DataTypes.UUID, allowNull: false },
      requesterId: { type: DataTypes.UUID, allowNull: false },
      assignedTechnicianId: { type: DataTypes.UUID, allowNull: true },
      title: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: false },
      priority: {
        type: DataTypes.ENUM(...Object.values(TICKET_PRIORITY)),
        allowNull: false,
        defaultValue: TICKET_PRIORITY.MEDIUM,
      },
      status: {
        type: DataTypes.ENUM(...Object.values(TICKET_STATUS)),
        allowNull: false,
        defaultValue: TICKET_STATUS.OPEN,
      },
      responseSlaMinutes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      resolutionSlaMinutes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
      respondedAt: { type: DataTypes.DATE, allowNull: true },
      resolvedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
      sequelize,
      modelName: "Ticket",
      tableName: "tickets",
    }
  );

  return Ticket;
};
