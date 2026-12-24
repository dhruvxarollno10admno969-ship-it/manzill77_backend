
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({
  path: path.join(__dirname, "../.env"),
});

const express = require("express");
const cors = require("cors");

const { auth, db } = require("./config/firebase");
const vehicleRoutes = require("./routes/vehicleRoutes");

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS."));
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Idempotency-Key",
    ],
  })
);

app.use(express.json({ limit: "1mb" }));

app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "MANZILL77 backend is running.",
  });
});

app.get("/api/test-firebase", async (req, res) => {
  try {
    await auth.listUsers(1);
    await db.listCollections();

    res.json({
      success: true,
      message: "Firebase Admin connected successfully.",
    });
  } catch (error) {
    console.error("Firebase test error:", error);

    res.status(500).json({
      success: false,
      message: "Firebase connection failed.",
    });
  }
});

app.use("/api/vehicles", vehicleRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    code: "NOT_FOUND",
    message: "API endpoint not found.",
  });
});

app.use((error, req, res, next) => {
  console.error("API error:", error);

  if (res.headersSent) {
    return next(error);
  }

  res.status(error.status || 500).json({
    success: false,
    message:
      error.status && error.status < 500
        ? error.message
        : "Internal server error.",
  });
});

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MANZILL77 backend running on port ${PORT}`);
  });
}

module.exports = app;
