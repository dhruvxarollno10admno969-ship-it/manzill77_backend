require("dotenv").config({
  path: require("path").join(__dirname, ".env"),
});

const express = require("express");
const cors = require("cors");
const path = require("path");

const { initializeApp, applicationDefault } =
  require("firebase-admin/app");

initializeApp({
  credential: applicationDefault(),
});

const vehicleRoutes = require("./routes/vehicleRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  })
);

app.use(express.json());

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
    const { getAuth } = require("firebase-admin/auth");

    await getAuth().listUsers(1);

    res.json({
      success: true,
      message: "Firebase Admin connected successfully!",
    });
  } catch (error) {
    console.error("Firebase test error:", error.message);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

app.use("/api/vehicles", vehicleRoutes);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`MANZILL77 backend running on port ${PORT}`);
});