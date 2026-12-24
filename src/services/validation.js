
const { normalizeTripType } = require("./pricing");

function nowInZone(timeZone = "Asia/Kolkata") {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes:
      Number(values.hour) * 60 +
      Number(values.minute),
  };
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function isValidTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");
}

function createError(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function parseTrip(input = {}) {
  const vehicleId = String(input.vehicleId || "").trim();

  if (
    !vehicleId ||
    vehicleId.length > 128 ||
    /[\/\\]/.test(vehicleId)
  ) {
    throw createError("Invalid vehicle selection.", "INVALID_VEHICLE");
  }

  const locations = [
    input.pickupLocation,
    input.destinationLocation,
  ];

  const parsedLocations = locations.map((location) => {
    const lat = Number(location?.lat);
    const lng = Number(location?.lng);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      throw createError(
        "Invalid pickup or destination location.",
        "INVALID_LOCATION"
      );
    }

    return { lat, lng };
  });

  const [pickupLocation, destinationLocation] = parsedLocations;

  if (
    Math.abs(pickupLocation.lat - destinationLocation.lat) < 1e-4 &&
    Math.abs(pickupLocation.lng - destinationLocation.lng) < 1e-4
  ) {
    throw createError(
      "Pickup and destination cannot be the same.",
      "SAME_LOCATION"
    );
  }

  return {
    vehicleId,
    pickupLocation,
    destinationLocation,
  };
}

function parseBooking(
  input = {},
  {
    timezone = "Asia/Kolkata",
    minLeadMinutes = 30,
  } = {}
) {
  const tripType = normalizeTripType(input.tripType);

  if (!tripType) {
    throw createError("Invalid trip type.", "INVALID_TRIP_TYPE");
  }

  const pickup = String(input.pickup || "").trim();
  const destination = String(input.destination || "").trim();

  if (!pickup || !destination) {
    throw createError(
      "Pickup and destination are required.",
      "INVALID_TRIP"
    );
  }

  const trip = parseTrip(input);

  if (!isValidDate(input.date)) {
    throw createError("Invalid journey date.", "INVALID_DATE");
  }

  if (!isValidTime(input.time)) {
    throw createError("Invalid pickup time.", "INVALID_TIME");
  }

  const today = nowInZone(timezone);

  if (input.date < today.date) {
    throw createError(
      "Journey date cannot be in the past.",
      "PAST_DATE"
    );
  }

  if (input.date === today.date) {
    const pickupMinutes =
      Number(input.time.slice(0, 2)) * 60 +
      Number(input.time.slice(3, 5));

    if (pickupMinutes - today.minutes < minLeadMinutes) {
      throw createError(
        `Pickup must be at least ${minLeadMinutes} minutes from now.`,
        "PICKUP_TOO_SOON"
      );
    }
  }

  const passengers = Number(input.passengers);

  if (
    !Number.isInteger(passengers) ||
    passengers < 1 ||
    passengers > 50
  ) {
    throw createError(
      "Invalid passenger count.",
      "INVALID_PASSENGERS"
    );
  }

  let returnTime = "";

  if (tripType === "Road Trip") {
    returnTime = String(input.returnTime || "");

    if (!isValidTime(returnTime)) {
      throw createError(
        "A valid return time is required.",
        "INVALID_RETURN_TIME"
      );
    }

    if (returnTime <= input.time) {
      throw createError(
        "Return time must be later than pickup time.",
        "INVALID_RETURN_TIME"
      );
    }
  }

  return {
    tripType,
    pickup,
    destination,
    ...trip,
    date: input.date,
    time: input.time,
    returnTime,
    passengers,
  };
}

module.exports = {
  nowInZone,
  parseTrip,
  parseBooking,
};
