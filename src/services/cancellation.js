
const DEFAULT_POLICY = {
  enabled: true,
  freeBeforeMinutes: 90,
  chargePercent: 3,
  timezone: "Asia/Kolkata",
};

function sanitizePolicy(input = {}, { strict = false } = {}) {
  const policy = {
    enabled: input.enabled !== false,
    freeBeforeMinutes: Number(input.freeBeforeMinutes ?? 90),
    chargePercent: Number(input.chargePercent ?? 3),
    timezone: input.timezone || "Asia/Kolkata",
  };

  const valid =
    Number.isInteger(policy.freeBeforeMinutes) &&
    policy.freeBeforeMinutes >= 0 &&
    policy.freeBeforeMinutes <= 10080 &&
    Number.isFinite(policy.chargePercent) &&
    policy.chargePercent >= 0 &&
    policy.chargePercent <= 100 &&
    typeof policy.timezone === "string" &&
    policy.timezone.length > 0;

  if (!valid) {
    if (strict) {
      const error = new Error("Invalid cancellation policy.");
      error.code = "INVALID_POLICY";
      throw error;
    }

    return { ...DEFAULT_POLICY };
  }

  return policy;
}

function pickupInstant(date, time, timeZone = "Asia/Kolkata") {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date || "") ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time || "")
  ) {
    return NaN;
  }

  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);

  const target = Date.UTC(
    year,
    month - 1,
    day,
    hour,
    minute
  );

  if (
    new Date(target).toISOString().slice(0, 10) !== date
  ) {
    return NaN;
  }

  let result = target;

  try {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });

    for (let i = 0; i < 3; i += 1) {
      const parts = Object.fromEntries(
        formatter
          .formatToParts(new Date(result))
          .map((part) => [part.type, part.value])
      );

      const represented = Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        Number(parts.hour),
        Number(parts.minute),
        Number(parts.second)
      );

      const difference = target - represented;

      result += difference;

      if (difference === 0) break;
    }

    return result;
  } catch {
    return NaN;
  }
}

function evaluateCancellation({
  booking,
  policy = DEFAULT_POLICY,
  now = Date.now(),
  timeZone,
  asAdmin = false,
}) {
  const safePolicy = sanitizePolicy(policy);
  const zone = timeZone || safePolicy.timezone;

  const status = String(booking?.status || "")
    .trim()
    .toLowerCase();

  if (status === "cancelled") {
    return {
      allowed: false,
      code: "ALREADY_CANCELLED",
      charge: 0,
      percent: 0,
      rule: "Already cancelled",
    };
  }

  if (["completed", "rejected"].includes(status)) {
    return {
      allowed: false,
      code: "NOT_CANCELLABLE",
      charge: 0,
      percent: 0,
      rule: "Booking cannot be cancelled",
    };
  }

  if (status === "pending" || !safePolicy.enabled) {
    return {
      allowed: true,
      code: "CANCELLATION_FREE",
      charge: 0,
      percent: 0,
      rule: "Free cancellation",
    };
  }

  const pickup = pickupInstant(
    booking?.date,
    booking?.time,
    zone
  );

  if (!Number.isFinite(pickup)) {
    return {
      allowed: true,
      code: "LEGACY_DATE",
      charge: 0,
      percent: 0,
      rule: "Legacy booking — free cancellation",
    };
  }

  const minutesBeforePickup = (pickup - now) / 60000;

  if (minutesBeforePickup <= 0 && !asAdmin) {
    return {
      allowed: false,
      code: "PICKUP_PASSED",
      charge: 0,
      percent: 0,
      rule: "Pickup time has passed",
    };
  }

  if (
    minutesBeforePickup >
    safePolicy.freeBeforeMinutes
  ) {
    return {
      allowed: true,
      code: "CANCELLATION_FREE",
      charge: 0,
      percent: 0,
      rule: "More than 90 minutes before pickup",
    };
  }

  const fare = Number(booking?.fare);

  if (!Number.isFinite(fare) || fare < 0) {
    return {
      allowed: false,
      code: "INVALID_FARE",
      charge: 0,
      percent: 0,
      rule: "Booking fare is invalid",
    };
  }

  const percent = safePolicy.chargePercent;
  const charge = Math.min(
    fare,
    Math.ceil((fare * percent) / 100)
  );

  return {
    allowed: true,
    code: "CANCELLATION_CHARGE",
    charge,
    percent,
    rule: "Within 90 minutes of pickup",
  };
}

module.exports = {
  DEFAULT_POLICY,
  sanitizePolicy,
  pickupInstant,
  evaluateCancellation,
};
