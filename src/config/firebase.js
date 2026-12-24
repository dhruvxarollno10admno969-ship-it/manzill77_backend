
const {
  initializeApp,
  applicationDefault,
  getApps,
} = require("firebase-admin/app");

const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

const app =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: applicationDefault(),
      });

const auth = getAuth(app);
const db = getFirestore(app);

module.exports = {
  app,
  auth,
  db,
};
