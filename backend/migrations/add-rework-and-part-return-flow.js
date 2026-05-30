const sequelize = require("../src/config/database");
const { Sequelize } = require("sequelize");

async function addColumnIfMissing(queryInterface, table, description, name, definition) {
  if (!description[name]) {
    await queryInterface.addColumn(table, name, definition);
    console.log(`[migrate] Added ${table}.${name}`);
  }
}

async function run() {
  const queryInterface = sequelize.getQueryInterface();
  try {
    await sequelize.authenticate();

    await sequelize.query(
      "ALTER TABLE `inventory_transactions` MODIFY COLUMN `type` ENUM('RECEIPT','USAGE','RETURN') NOT NULL"
    );

    const workOrders = await queryInterface.describeTable("work_orders");
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "rework_count", {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    });
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "last_rejected_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "last_rejection_reason", {
      type: Sequelize.TEXT,
      allowNull: true,
    });

    const partUsages = await queryInterface.describeTable("part_usages");
    await addColumnIfMissing(queryInterface, "part_usages", partUsages, "returned_quantity", {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    });

    console.log("[migrate] Rework and part return flow completed");
  } finally {
    await sequelize.close();
  }
}

run().catch((error) => {
  console.error("[migrate] FAILED:", error);
  process.exit(1);
});
