const DEMO_PASSWORD = "Demo@123";
const DEMO_PREFIX = "DEMO";

const masterTypes = ["LOCATION", "DEPARTMENT", "ASSET_CATEGORY", "COST_CENTER"];

const statuses = {
  tickets: ["OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"],
  workOrders: ["OPEN", "PLANNED", "SCHEDULED", "IN_PROGRESS", "COMPLETED", "VERIFIED", "CLOSED", "CANCELLED"],
  priorities: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
  invoice: ["PENDING", "CONFIRMED", "CANCELLED"],
};

const pad = (value) => String(value).padStart(2, "0");
const code = (type, index) => `${DEMO_PREFIX}-${type}-${pad(index)}`;
const email = (role, index) => `${DEMO_PREFIX.toLowerCase()}-${role}-${pad(index)}@cmms.local`;
const date = (day) => `2026-05-${pad(day)}`;
const amount = (value) => Number(value.toFixed(2));

module.exports = {
  DEMO_PASSWORD,
  DEMO_PREFIX,
  amount,
  code,
  date,
  email,
  masterTypes,
  pad,
  statuses,
};
