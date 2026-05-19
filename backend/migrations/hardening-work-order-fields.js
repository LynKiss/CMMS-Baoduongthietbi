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
      "ALTER TABLE `work_orders` MODIFY COLUMN `status` ENUM('OPEN','PLANNED','SCHEDULED','IN_PROGRESS','COMPLETED','VERIFIED','CLOSED','CANCELLED') NOT NULL DEFAULT 'OPEN'"
    );

    const workOrders = await queryInterface.describeTable("work_orders");
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "verified_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "closed_at", {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "due_date", {
      type: Sequelize.DATEONLY,
      allowNull: true,
    });
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "due_run_hours", {
      type: Sequelize.INTEGER.UNSIGNED,
      allowNull: true,
    });
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "failure_mode", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "cause_code", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "remedy_code", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "downtime_category", {
      type: Sequelize.STRING(100),
      allowNull: true,
    });
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "severity", {
      type: Sequelize.STRING(40),
      allowNull: true,
    });
    await addColumnIfMissing(queryInterface, "work_orders", workOrders, "safety_impact", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });

    console.log("[migrate] Hardening work order fields completed");
  } finally {
    await sequelize.close();
  }
}

run().catch((error) => {
  console.error("[migrate] FAILED:", error);
  process.exit(1);
});
