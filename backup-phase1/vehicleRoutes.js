
const express = require("express");
const { getAuth } = require("firebase-admin/auth");
const upload = require("../middleware/upload");

const router = express.Router();

async function verifyAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decodedToken = await getAuth().verifyIdToken(token);

    const adminEmail = (
      process.env.ADMIN_EMAIL || ""
    ).trim().toLowerCase();

    const userEmail = (
      decodedToken.email || ""
    ).trim().toLowerCase();

    if (!adminEmail || userEmail !== adminEmail) {
      return res.status(403).json({
        success: false,
        message: "Admin access denied.",
      });
    }

    req.user = decodedToken;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
}

router.post(
  "/upload",
  verifyAdmin,
  (req, res, next) => {
    upload.single("image")(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.message,
        });
      }

      next();
    });
  },
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image.",
      });
    }

    const imageUrl =
      `${process.env.PUBLIC_BASE_URL}/uploads/vehicles/${req.file.filename}`;

    return res.status(200).json({
      success: true,
      message: "Vehicle image uploaded successfully.",
      imageUrl,
    });
  }
);

module.exports = router;
