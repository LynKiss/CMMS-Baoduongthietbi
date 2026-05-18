const asyncHandler = require("../utils/async-handler");

const healthCheck = asyncHandler(async (req, res) => {
  res.json({
    service: "cmms-backend",
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

module.exports = {
  healthCheck,
};
