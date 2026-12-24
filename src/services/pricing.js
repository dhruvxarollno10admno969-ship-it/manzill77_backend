
function normalizeTripType(value) {
  const normalized = String(value || "")
    .trim()
    .toLowerCase();

  if (["one way", "oneway"].includes(normalized)) {
    return "One Way";
  }

  if (["road trip", "round trip", "roundtrip"].includes(normalized)) {
    return "Road Trip";
  }

  return null;
}

function numberOr(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeVehicle(id, data = {}) {
  const legacyRate = numberOr(
    data.pricePerKm ?? data.price ?? data.ratePerKm,
    0
  );

  const baseFare = numberOr(
    data.baseFare ?? data.basePrice,
    0
  );

  const oneWayPricePerKm = numberOr(
    data.oneWayPricePerKm,
    legacyRate
  );

  const roadTripPricePerKm = numberOr(
    data.roadTripPricePerKm,
    legacyRate
  );

  const maxPassengers = numberOr(
    data.passengers ??
      data.maxPassengers ??
      data.seats ??
      data.capacity,
    4
  );

  const status = String(data.status || "Available")
    .trim()
    .toLowerCase();

  return {
    id,
    name:
      data.name ||
      data.vehicleName ||
      data.model ||
      data.title ||
      "Car",
    number: data.number || "",
    type: data.type || "",
    image: data.image || data.imageUrl || "",
    description: data.description || "",
    baseFare,
    oneWayPricePerKm,
    roadTripPricePerKm,
    maxPassengers,
    luggage: numberOr(data.luggage, 0),
    available:
      data.available !== false &&
      data.isAvailable !== false &&
      !["maintenance", "unavailable", "inactive"].includes(status),
    status: data.status || "Available",
  };
}

function isBookable(vehicle) {
  if (!vehicle || vehicle.available === false) {
    return false;
  }

  return (
    Number.isFinite(vehicle.baseFare) &&
    vehicle.baseFare >= 0 &&
    Number.isFinite(vehicle.oneWayPricePerKm) &&
    vehicle.oneWayPricePerKm >= 0 &&
    Number.isFinite(vehicle.roadTripPricePerKm) &&
    vehicle.roadTripPricePerKm >= 0 &&
    Number.isFinite(vehicle.maxPassengers) &&
    vehicle.maxPassengers >= 1
  );
}

function calculateFare({
  tripType,
  vehicle,
  oneWayDistance,
  returnDistance = 0,
}) {
  const normalizedTripType = normalizeTripType(tripType);

  if (!normalizedTripType) {
    throw new Error("Invalid trip type.");
  }

  if (!isBookable(vehicle)) {
    throw new Error("Selected vehicle is not bookable.");
  }

  const outbound = Number(oneWayDistance);
  const returning = Number(returnDistance);

  if (
    !Number.isFinite(outbound) ||
    outbound <= 0 ||
    !Number.isFinite(returning) ||
    returning < 0
  ) {
    throw new Error("Invalid journey distance.");
  }

  if (normalizedTripType === "Road Trip" && returning <= 0) {
    throw new Error("Return distance is required for a road trip.");
  }

  const distance =
    normalizedTripType === "Road Trip"
      ? Math.round((outbound + returning) * 10) / 10
      : Math.round(outbound * 10) / 10;

  const baseFare =
    normalizedTripType === "One Way"
      ? vehicle.baseFare
      : 0;

  const pricePerKm =
    normalizedTripType === "One Way"
      ? vehicle.oneWayPricePerKm
      : vehicle.roadTripPricePerKm;

  const distanceFare = distance * pricePerKm;

  const fare = Math.ceil(baseFare + distanceFare);

  return {
    tripType: normalizedTripType,
    distance,
    baseFare,
    pricePerKm,
    distanceFare,
    fare,
    currency: "INR",
  };
}

module.exports = {
  normalizeTripType,
  normalizeVehicle,
  isBookable,
  calculateFare,
};
