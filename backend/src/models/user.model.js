const { DataTypes, Model } = require("sequelize");
const bcrypt = require("bcrypt");
const { USER_ROLES } = require("../constants/enums");

class User extends Model {
  async comparePassword(password) {
    return bcrypt.compare(password, this.passwordHash);
  }
}

module.exports = (sequelize) => {
  User.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      name: { type: DataTypes.STRING(120), allowNull: false },
      email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
      passwordHash: { type: DataTypes.STRING(255), allowNull: false },
      role: {
        type: DataTypes.ENUM(...Object.values(USER_ROLES)),
        allowNull: false,
        defaultValue: USER_ROLES.USER,
      },
      jobTitle: { type: DataTypes.STRING(120), allowNull: true },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      notifyInApp: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      notifyEmail: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      notifyAssignment: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      notifySchedule: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    {
      sequelize,
      modelName: "User",
      tableName: "users",
      hooks: {
        beforeCreate: async (user) => {
          user.passwordHash = await bcrypt.hash(user.passwordHash, 10);
        },
        beforeUpdate: async (user) => {
          if (user.changed("passwordHash")) {
            user.passwordHash = await bcrypt.hash(user.passwordHash, 10);
          }
        },
      },
      defaultScope: {
        attributes: { exclude: ["passwordHash"] },
      },
      scopes: {
        withPassword: {},
      },
    }
  );

  return User;
};
