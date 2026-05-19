const test = require("node:test");
const assert = require("node:assert/strict");
const {
  assertCanTransitionWorkOrder,
  calculateNextScheduleDue,
  calculateWeightedAverageCost,
  syncTicketStatusForWorkOrder,
} = require("../src/domain/cmms-rules");
const { WORK_ORDER_STATUS } = require("../src/constants/enums");

test("weighted average cost uses current stock value and receipt value", () => {
  const cost = calculateWeightedAverageCost({
    currentQuantity: 10,
    currentAverageCost: 100,
    receiveQuantity: 5,
    receiveUnitCost: 130,
  });
  assert.equal(cost, 110);
});

test("weighted average cost rejects invalid quantities", () => {
  assert.throws(
    () =>
      calculateWeightedAverageCost({
        currentQuantity: 10,
        currentAverageCost: 100,
        receiveQuantity: 0,
        receiveUnitCost: 130,
      }),
    /Quantity must be greater/
  );
});

test("work order lifecycle blocks invalid transitions", () => {
  assert.doesNotThrow(() => assertCanTransitionWorkOrder(WORK_ORDER_STATUS.OPEN, WORK_ORDER_STATUS.IN_PROGRESS));
  assert.doesNotThrow(() => assertCanTransitionWorkOrder(WORK_ORDER_STATUS.COMPLETED, WORK_ORDER_STATUS.VERIFIED));
  assert.throws(
    () => assertCanTransitionWorkOrder(WORK_ORDER_STATUS.CLOSED, WORK_ORDER_STATUS.IN_PROGRESS),
    /Invalid work order transition/
  );
});

test("work order status maps to ticket status", () => {
  assert.equal(syncTicketStatusForWorkOrder(WORK_ORDER_STATUS.IN_PROGRESS), "IN_PROGRESS");
  assert.equal(syncTicketStatusForWorkOrder(WORK_ORDER_STATUS.COMPLETED), "RESOLVED");
  assert.equal(syncTicketStatusForWorkOrder(WORK_ORDER_STATUS.CLOSED), "CLOSED");
  assert.equal(syncTicketStatusForWorkOrder(WORK_ORDER_STATUS.OPEN), null);
});

test("schedule next due date increments time-based units", () => {
  const next = calculateNextScheduleDue({
    scheduleType: "TIME_BASED",
    frequencyValue: 2,
    frequencyUnit: "WEEK",
    nextDueDate: "2026-05-19",
  });
  assert.deepEqual(next, { nextDueDate: "2026-06-02" });
});

test("schedule next due run hours increments meter-based schedules", () => {
  const next = calculateNextScheduleDue({
    scheduleType: "METER_BASED",
    frequencyValue: 250,
    nextDueRunHours: 1000,
  });
  assert.deepEqual(next, { nextDueRunHours: 1250 });
});
