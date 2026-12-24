
const { auth } = require("../config/firebase");

async function verifyToken(req, res, next) {
  try {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        code: "AUTH_REQUIRED",
        message: "Authentication required.",
      });
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        code: "AUTH_REQUIRED",
        message: "Authentication token is missing.",
      });
    }

    const decodedToken = await auth.verifyIdToken(token);

    req.user = decodedToken;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      code: "INVALID_TOKEN",
      message: "Invalid or expired authentication token.",
    });
  }
}

async function verifyAdmin(req, res, next) {
  try {
    const adminEmail = (process.env.ADMIN_EMAIL || "")
      .trim()
      .toLowerCase();

    const userEmail = (req.user?.email || "")
      .trim()
      .toLowerCase();

    if (!adminEmail || userEmail !== adminEmail) {
      return res.status(403).json({
        success: false,
        code: "ADMIN_ACCESS_DENIED",
        message: "Admin access denied.",
      });
    }

    next();
  } catch (error) {
    return res.status(403).json({
      success: false,
      message: "Admin access denied.",
    });
  }
}

module.exports = {
  verifyToken,
  verifyAdmin,
};
