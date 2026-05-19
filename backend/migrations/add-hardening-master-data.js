const sequelize = require("../src/config/database");
const { Sequelize } = require("sequelize");

async function addColumnIfMissing(queryInterface, table, description, name, definition) {
  if (!description[name]) await queryInterface.addColumn(table, name, definition);
}

async function run() {
  const queryInterface = sequelize.getQueryInterface();
  try {
    await sequelize.authenticate();
    const tables = await queryInterface.showAllTables();
    if (!tables.includes("master_data")) {
      await queryInterface.createTable("master_data", {
        id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
        type: { type: Sequelize.STRING(50), allowNull: false },
        code: { type: Sequelize.STRING(50), allowNull: false },
        name: { type: Sequelize.STRING(150), allowNull: false },
        description: { type: Sequelize.TEXT, allowNull: true },
        is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
        created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
        updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      });
      await queryInterface.addIndex("master_data", ["type", "code"], { unique: true });
    }

    const assets = await queryInterface.describeTable("assets");
    await addColumnIfMissing(queryInterface, "assets", assets, "location_id", { type: Sequelize.UUID, allowNull: true });
    await addColumnIfMissing(queryInterface, "assets", assets, "department_id", { type: Sequelize.UUID, allowNull: true });
    await addColumnIfMissing(queryInterface, "assets", assets, "asset_category_id", { type: Sequelize.UUID, allowNull: true });
    await addColumnIfMissing(queryInterface, "assets", assets, "cost_center_id", { type: Sequelize.UUID, allowNull: true });

    console.log("[migrate] Master data hardening completed");
  } finally {
    await sequelize.close();
  }
}

run().catch((error) => {
  console.error("[migrate] FAILED:", error);
  process.exit(1);
});
