const test = require("node:test");
const assert = require("node:assert");
const { calculateFare, normalizeVehicle, isBookable, normalizeTripType } = require("../src/services/pricing");

const sedan = normalizeVehicle("v1", { name: "Dzire", baseFare: 100, oneWayPricePerKm: 12, roadTripPricePerKm: 10, seats: 4 });

test("one way = base fare + km rate, rounded up", () => {
  const r = calculateFare({ tripType: "One Way", vehicle: sedan, oneWayDistance: 12.34 });
  assert.equal(r.distance, 12.3);
  assert.equal(r.fare, Math.ceil(100 + 12.3 * 12));
  assert.equal(r.baseFare, 100);
});

test("road trip = both legs at road-trip rate, no base fare", () => {
  const r = calculateFare({ tripType: "Road Trip", vehicle: sedan, oneWayDistance: 50, returnDistance: 52 });
  assert.equal(r.distance, 102);
  assert.equal(r.baseFare, 0);
  assert.equal(r.fare, 1020);
});

test("legacy vehicle fields are understood", () => {
  const v = normalizeVehicle("v2", { model: "Innova", price: "15", capacity: 7, status: "Available" });
  assert.equal(v.name, "Innova");
  assert.equal(v.oneWayPricePerKm, 15);
  assert.equal(v.maxPassengers, 7);
  assert.ok(isBookable(v));
});

test("unavailable vehicles are not bookable", () => {
  assert.equal(isBookable(normalizeVehicle("x", { status: "Maintenance" })), false);
  assert.equal(isBookable(normalizeVehicle("x", { available: false })), false);
});

test("trip type aliases", () => {
  assert.equal(normalizeTripType("Round Trip"), "Road Trip");
  assert.equal(normalizeTripType("one way"), "One Way");
  assert.equal(normalizeTripType("hourly"), null);
});
