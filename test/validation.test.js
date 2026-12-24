const test = require("node:test");
const assert = require("node:assert");
const { parseBooking, parseTrip, nowInZone } = require("../src/services/validation");

const opts = { timezone: "Asia/Kolkata", minLeadMinutes: 30 };
const tomorrow = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);

const valid = {
  tripType: "One Way",
  pickup: "Jalandhar Bus Stand",
  destination: "Amritsar Airport",
  pickupLocation: { lat: 31.32, lng: 75.57 },
  destinationLocation: { lat: 31.7, lng: 74.8 },
  vehicleId: "abc123",
  date: tomorrow,
  time: "09:30",
  passengers: 2,
};

const code = (fn) => {
  try { fn(); } catch (e) { return e.code; }
  return null;
};

test("accepts a valid booking", () => {
  const b = parseBooking(valid, opts);
  assert.equal(b.tripType, "One Way");
  assert.equal(b.passengers, 2);
  assert.equal(b.returnTime, "");
});

test("rejects past dates", () => {
  assert.equal(code(() => parseBooking({ ...valid, date: "2020-01-01" }, opts)), "PAST_DATE");
});

test("rejects a pickup too soon today", () => {
  const now = nowInZone("Asia/Kolkata");
  if (now.minutes > 23 * 60) return; // can't build a same-day time near midnight
  const hh = String(Math.floor(now.minutes / 60)).padStart(2, "0");
  const mm = String(now.minutes % 60).padStart(2, "0");
  assert.equal(code(() => parseBooking({ ...valid, date: now.date, time: `${hh}:${mm}` }, opts)), "PICKUP_TOO_SOON");
});

test("road trip needs a later return time", () => {
  const rt = { ...valid, tripType: "Round Trip" };
  assert.equal(code(() => parseBooking(rt, opts)), "INVALID_RETURN_TIME");
  assert.equal(code(() => parseBooking({ ...rt, returnTime: "08:00" }, opts)), "INVALID_RETURN_TIME");
  assert.equal(parseBooking({ ...rt, returnTime: "18:00" }, opts).tripType, "Road Trip");
});

test("rejects bad coordinates and identical points", () => {
  assert.equal(code(() => parseTrip({ ...valid, pickupLocation: { lat: "x", lng: 1 } })), "INVALID_LOCATION");
  assert.equal(code(() => parseTrip({ ...valid, destinationLocation: valid.pickupLocation })), "SAME_LOCATION");
});

test("rejects bad passenger counts and vehicle ids", () => {
  assert.equal(code(() => parseBooking({ ...valid, passengers: 0 }, opts)), "INVALID_PASSENGERS");
  assert.equal(code(() => parseBooking({ ...valid, passengers: 2.5 }, opts)), "INVALID_PASSENGERS");
  assert.equal(code(() => parseTrip({ ...valid, vehicleId: "a/b" })), "INVALID_VEHICLE");
});
