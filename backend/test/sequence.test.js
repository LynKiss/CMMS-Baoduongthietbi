const test = require("node:test");
const assert = require("node:assert/strict");
const { buildMonthlyPrefix } = require("../src/utils/sequence");

test("buildMonthlyPrefix formats prefix as PREFIX-YYYYMM", () => {
  assert.equal(buildMonthlyPrefix("WO", new Date("2026-05-19T00:00:00Z")), "WO-202605");
});
