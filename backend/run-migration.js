/**
 * Simple migration runner script
 * Run with: node run-migration.js
 */

// Use the sequelize instance directly from the config
const sequelize = require("./src/config/database");
const { Sequelize } = require("sequelize");

async function runMigration() {
  try {
    await sequelize.authenticate();
    console.log("Connected to database successfully.");

    const queryInterface = sequelize.getQueryInterface();

    // Check if columns already exist
    const tableDescription = await queryInterface.describeTable("users");

    // Add jobTitle column if not exists
    if (!tableDescription.jobTitle) {
      await queryInterface.addColumn("users", "jobTitle", {
        type: Sequelize.STRING(120),
        allowNull: true,
      });
      console.log("Added jobTitle column to users table");
    } else {
      console.log("jobTitle column already exists");
    }

    // Add notifySchedule column if not exists
    if (!tableDescription.notifySchedule) {
      await queryInterface.addColumn("users", "notifySchedule", {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      });
      console.log("Added notifySchedule column to users table");
    } else {
      console.log("notifySchedule column already exists");
    }

    console.log("Migration completed successfully!");
    await sequelize.close();
  } catch (error) {
    console.error("Migration failed:", error);
    await sequelize.close();
    process.exit(1);
  }
}

runMigration();