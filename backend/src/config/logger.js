const log = (level, message, meta) => {
  const timestamp = new Date().toISOString();
  const payload = meta ? ` ${JSON.stringify(meta)}` : "";
  console[level](`[${timestamp}] [${level.toUpperCase()}] ${message}${payload}`);
};

module.exports = {
  info: (message, meta) => log("log", message, meta),
  warn: (message, meta) => log("warn", message, meta),
  error: (message, meta) => log("error", message, meta),
};
