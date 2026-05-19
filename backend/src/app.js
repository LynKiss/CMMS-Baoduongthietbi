const express = require("express");
const cors = require("cors");
const env = require("./config/env");
const routes = require("./routes");
const errorHandler = require("./middlewares/error-handler");

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.security.corsOrigins.length === 0 || env.security.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
  })
);
app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "8mb" }));
app.use("/uploads", express.static("uploads"));

app.use("/api", routes);

app.use(errorHandler);

module.exports = app;
