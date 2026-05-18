const app = require("./app");
const env = require("./config/env");
const logger = require("./config/logger");
const { sequelize } = require("./models");
const { bootstrapData } = require("./seeders/bootstrap");

const startServer = async () => {
  try {
    await sequelize.authenticate();
    logger.info("Database connection established");

    if (env.db.sync) {
      await sequelize.sync({ alter: env.db.alter });
      logger.info("Database schema synchronized", { alter: env.db.alter });
    }

    await bootstrapData();
    logger.info("Bootstrap data prepared");

    app.listen(env.port, () => {
      logger.info(`${env.appName} listening on port ${env.port}`);
    });
  } catch (error) {
    logger.error("Failed to start server", { message: error.message });
    process.exit(1);
  }
};

startServer();
