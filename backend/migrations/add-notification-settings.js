/**
 * Migration to add notification settings fields to users table
 * Run this migration to add: jobTitle, notifySchedule
 * Note: notifyInApp, notifyEmail, notifyAssignment already exist
 */

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add jobTitle column if not exists
    await queryInterface.addColumn("users", "jobTitle", {
      type: Sequelize.STRING(120),
      allowNull: true,
    });

    // Add notifySchedule column if not exists
    await queryInterface.addColumn("users", "notifySchedule", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Remove notifySchedule column
    await queryInterface.removeColumn("users", "notifySchedule");

    // Remove jobTitle column
    await queryInterface.removeColumn("users", "jobTitle");
  },
};