
const express = require("express");
const upload = require("../middleware/upload");
const {
  verifyToken,
  verifyAdmin,
} = require("../middleware/auth");

const router = express.Router();

router.post(
  "/upload",
  verifyToken,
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

    const publicUrl = (
      process.env.PUBLIC_URL ||
      process.env.PUBLIC_BASE_URL ||
      ""
    ).replace(/\/+$/, "");

    if (!publicUrl) {
      return res.status(500).json({
        success: false,
        message: "PUBLIC_URL is not configured.",
      });
    }

    const imageUrl =
      `${publicUrl}/uploads/vehicles/${req.file.filename}`;

    return res.status(200).json({
      success: true,
      message: "Vehicle image uploaded successfully.",
      imageUrl,
    });
  }
);

module.exports = router;
