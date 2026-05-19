const dotenv = require("dotenv");

dotenv.config();

const parseBoolean = (value, fallback = false) => {
  if (value === undefined) return fallback;
  return String(value).toLowerCase() === "true";
};

const parseList = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const env = {
  appName: process.env.APP_NAME || "CMMS Backend",
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 4000),
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    name: process.env.DB_NAME || "cmms",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    logging: String(process.env.DB_LOGGING || "false") === "true",
    sync: String(process.env.DB_SYNC || "true") === "true",
    alter: String(process.env.DB_ALTER || "false") === "true",
  },
  jwt: {
    secret: process.env.JWT_SECRET || "cmms_secret",
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  },
  security: {
    allowPublicRegister: parseBoolean(process.env.ALLOW_PUBLIC_REGISTER, false),
    corsOrigins: parseList(process.env.CORS_ORIGINS),
    requireStrongEnv: parseBoolean(process.env.REQUIRE_STRONG_ENV, true),
  },
  defaultAdmin: {
    name: process.env.DEFAULT_ADMIN_NAME || "System Admin",
    email: process.env.DEFAULT_ADMIN_EMAIL || "admin@cmms.local",
    password: process.env.DEFAULT_ADMIN_PASSWORD || "Admin@123",
  },
};

if (env.nodeEnv === "production" && env.security.requireStrongEnv) {
  const weakSecrets = new Set(["cmms_secret", "change_this_secret", ""]);
  if (weakSecrets.has(env.jwt.secret)) {
    throw new Error("JWT_SECRET must be set to a strong value in production");
  }
  if (!env.security.corsOrigins.length) {
    throw new Error("CORS_ORIGINS must be configured in production");
  }
}

module.exports = env;
