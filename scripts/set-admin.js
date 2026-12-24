
const path = require("path");
require("dotenv").config({
  path: path.join(__dirname, "../.env"),
});

const { auth } = require("../src/config/firebase");

async function main() {
  const email = String(process.argv[2] || "")
    .trim()
    .toLowerCase();

  const revoke = process.argv.includes("--revoke");

  if (!email) {
    throw new Error(
      "Usage: npm run set-admin -- someone@example.com [--revoke]"
    );
  }

  const user = await auth.getUserByEmail(email);
  const claims = { ...(user.customClaims || {}) };

  if (revoke) {
    delete claims.admin;
  } else {
    claims.admin = true;
  }

  await auth.setCustomUserClaims(user.uid, claims);

  console.log(
    `${revoke ? "Revoked" : "Granted"} admin for ${email}.`
  );

  console.log("The user must sign out and sign in again.");
}

main().catch((error) => {
  console.error("Admin update failed:", error.message);
  process.exitCode = 1;
});
