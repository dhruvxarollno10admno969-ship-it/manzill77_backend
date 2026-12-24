
const test = require("node:test");
const assert = require("node:assert/strict");

const {
  DEFAULT_POLICY,
  sanitizePolicy,
  pickupInstant,
  evaluateCancellation,
} = require("../src/services/cancellation");

const TZ = "Asia/Kolkata";
const policy = sanitizePolicy(DEFAULT_POLICY);

const PICKUP = Date.UTC(2027, 0, 10, 4, 30);

const confirmed = {
  status: "Confirmed",
  fare: 1000,
  date: "2027-01-10",
  time: "10:00",
};

const hoursBefore = (hours) => PICKUP - hours * 36e5;

const evaluate = (booking, hours, extra = {}) =>
  evaluateCancellation({
    booking,
    policy,
    now: hoursBefore(hours),
    timeZone: TZ,
    ...extra,
  });

test("pickup time converts correctly to business timezone", () => {
  assert.equal(
    pickupInstant("2027-01-10", "10:00", TZ),
    PICKUP
  );

  assert.ok(Number.isNaN(pickupInstant("bad", "10:00", TZ)));
});

test("pending bookings cancel free", () => {
  const result = evaluate(
    { ...confirmed, status: "Pending" },
    0.5
  );

  assert.equal(result.allowed, true);
  assert.equal(result.charge, 0);
});

test("cancellation more than 90 minutes before pickup is free", () => {
  assert.equal(evaluate(confirmed, 48).charge, 0);
  assert.equal(evaluate(confirmed, 2).charge, 0);
  assert.equal(evaluate(confirmed, 1.51).charge, 0);
});

test("cancellation within 90 minutes costs 3 percent", () => {
  const result = evaluate(confirmed, 1);

  assert.equal(result.allowed, true);
  assert.equal(result.percent, 3);
  assert.equal(result.charge, 30);
});

test("90-minute boundary is chargeable", () => {
  const result = evaluate(confirmed, 1.5);

  assert.equal(result.charge, 30);
});

test("charges round up to whole rupees", () => {
  const result = evaluate(
    { ...confirmed, fare: 999 },
    1
  );

  assert.equal(result.charge, 30);
});

test("cancellation charge never exceeds booking fare", () => {
  const result = evaluate(
    { ...confirmed, fare: 10 },
    1
  );

  assert.equal(result.charge, 1);
});

test("customers cannot cancel after pickup", () => {
  const result = evaluate(confirmed, -1);

  assert.equal(result.allowed, false);
  assert.equal(result.code, "PICKUP_PASSED");
});

test("admins can cancel after pickup", () => {
  const result = evaluate(confirmed, -1, {
    asAdmin: true,
  });

  assert.equal(result.allowed, true);
  assert.equal(result.charge, 30);
});

test("completed bookings cannot be cancelled", () => {
  const result = evaluate(
    { ...confirmed, status: "Completed" },
    10
  );

  assert.equal(result.allowed, false);
  assert.equal(result.code, "NOT_CANCELLABLE");
});

test("cancelled bookings cannot be cancelled again", () => {
  const result = evaluate(
    { ...confirmed, status: "Cancelled" },
    10
  );

  assert.equal(result.allowed, false);
  assert.equal(result.code, "ALREADY_CANCELLED");
});

test("disabled policy makes cancellation free", () => {
  const result = evaluateCancellation({
    booking: confirmed,
    policy: { ...DEFAULT_POLICY, enabled: false },
    now: hoursBefore(1),
    timeZone: TZ,
  });

  assert.equal(result.charge, 0);
});

test("legacy invalid dates fall back to free cancellation", () => {
  const result = evaluate(
    { ...confirmed, date: "—", time: "—" },
    1
  );

  assert.equal(result.allowed, true);
  assert.equal(result.charge, 0);
});

test("strict policy validation rejects invalid values", () => {
  assert.throws(
    () =>
      sanitizePolicy(
        { ...DEFAULT_POLICY, chargePercent: 120 },
        { strict: true }
      ),
    { code: "INVALID_POLICY" }
  );
});
