const { ValidationError } = require("sequelize");

module.exports = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ValidationError) {
    return res.status(400).json({
      message: "Validation failed",
      errors: err.errors.map((item) => ({
        message: item.message,
        path: item.path,
        value: item.value,
      })),
    });
  }

  return res.status(err.statusCode || 500).json({
    message: err.message || "Internal server error",
    details: err.details || null,
  });
};
