const ApiError = require("../utils/api-error");
const { TICKET_STATUS, WORK_ORDER_STATUS } = require("../constants/enums");

const TERMINAL_WORK_ORDER_STATUSES = new Set([
  WORK_ORDER_STATUS.COMPLETED,
  WORK_ORDER_STATUS.VERIFIED,
  WORK_ORDER_STATUS.CLOSED,
  WORK_ORDER_STATUS.CANCELLED,
]);

const PART_ISSUE_BLOCKED_STATUSES = new Set([
  WORK_ORDER_STATUS.COMPLETED,
  WORK_ORDER_STATUS.VERIFIED,
  WORK_ORDER_STATUS.CLOSED,
  WORK_ORDER_STATUS.CANCELLED,
]);

const assertCanTransitionWorkOrder = (currentStatus, nextStatus) => {
  const allowed = {
    [WORK_ORDER_STATUS.OPEN]: [
      WORK_ORDER_STATUS.PLANNED,
      WORK_ORDER_STATUS.SCHEDULED,
      WORK_ORDER_STATUS.IN_PROGRESS,
      WORK_ORDER_STATUS.CANCELLED,
    ],
    [WORK_ORDER_STATUS.PLANNED]: [
      WORK_ORDER_STATUS.SCHEDULED,
      WORK_ORDER_STATUS.IN_PROGRESS,
      WORK_ORDER_STATUS.CANCELLED,
    ],
    [WORK_ORDER_STATUS.SCHEDULED]: [WORK_ORDER_STATUS.IN_PROGRESS, WORK_ORDER_STATUS.CANCELLED],
    [WORK_ORDER_STATUS.IN_PROGRESS]: [WORK_ORDER_STATUS.COMPLETED, WORK_ORDER_STATUS.CANCELLED],
    [WORK_ORDER_STATUS.COMPLETED]: [WORK_ORDER_STATUS.VERIFIED, WORK_ORDER_STATUS.CLOSED],
    [WORK_ORDER_STATUS.VERIFIED]: [WORK_ORDER_STATUS.CLOSED],
    [WORK_ORDER_STATUS.CLOSED]: [],
    [WORK_ORDER_STATUS.CANCELLED]: [],
  };

  if (currentStatus === nextStatus) return;
  if (!allowed[currentStatus]?.includes(nextStatus)) {
    throw new ApiError(400, `Invalid work order transition ${currentStatus} -> ${nextStatus}`);
  }
};

const syncTicketStatusForWorkOrder = (workOrderStatus) => {
  if (workOrderStatus === WORK_ORDER_STATUS.IN_PROGRESS) return TICKET_STATUS.IN_PROGRESS;
  if (workOrderStatus === WORK_ORDER_STATUS.COMPLETED || workOrderStatus === WORK_ORDER_STATUS.VERIFIED) {
    return TICKET_STATUS.RESOLVED;
  }
  if (workOrderStatus === WORK_ORDER_STATUS.CLOSED) return TICKET_STATUS.CLOSED;
  return null;
};

const calculateWeightedAverageCost = ({ currentQuantity, currentAverageCost, receiveQuantity, receiveUnitCost }) => {
  const oldQty = Number(currentQuantity || 0);
  const oldCost = Number(currentAverageCost || 0);
  const qty = Number(receiveQuantity);
  const unitCost = Number(receiveUnitCost);

  if (!Number.isFinite(qty) || qty <= 0) {
    throw new ApiError(400, "Quantity must be greater than 0");
  }
  if (!Number.isFinite(unitCost) || unitCost < 0) {
    throw new ApiError(400, "Unit cost must be greater than or equal to 0");
  }

  const totalQty = oldQty + qty;
  if (totalQty <= 0) return 0;

  return Number((((oldQty * oldCost) + (qty * unitCost)) / totalQty).toFixed(2));
};

const addDueDate = (date, value, unit) => {
  if (!date || !value) return null;
  const [year, month, day] = String(date).split("-").map(Number);
  if (!year || !month || !day) return null;
  const next = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(next.getTime())) return null;
  const amount = Number(value);

  if (unit === "DAY") next.setUTCDate(next.getUTCDate() + amount);
  if (unit === "WEEK") next.setUTCDate(next.getUTCDate() + amount * 7);
  if (unit === "MONTH") next.setUTCMonth(next.getUTCMonth() + amount);
  if (unit === "QUARTER") next.setUTCMonth(next.getUTCMonth() + amount * 3);
  if (unit === "YEAR") next.setUTCFullYear(next.getUTCFullYear() + amount);

  return next.toISOString().slice(0, 10);
};

const calculateNextScheduleDue = (schedule) => {
  if (schedule.scheduleType === "METER_BASED") {
    const current = Number(schedule.nextDueRunHours || 0);
    const increment = Number(schedule.frequencyValue || 0);
    return { nextDueRunHours: current + increment };
  }

  return {
    nextDueDate: addDueDate(schedule.nextDueDate, schedule.frequencyValue, schedule.frequencyUnit),
  };
};

module.exports = {
  PART_ISSUE_BLOCKED_STATUSES,
  TERMINAL_WORK_ORDER_STATUSES,
  assertCanTransitionWorkOrder,
  calculateNextScheduleDue,
  calculateWeightedAverageCost,
  syncTicketStatusForWorkOrder,
};
