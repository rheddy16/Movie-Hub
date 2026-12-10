// Checks the Firebase ID token sent by the React website.
// The Admin SDK ignores Firestore security rules, so this file is what
// protects the API from people who are not signed in.

const { auth } = require("../configurations/firebaseConfig");

// Reads "Authorization: Bearer <token>" from the request headers.
function getBearerToken(req) {
  const header = req.headers.authorization || "";

  if (!header.startsWith("Bearer ")) {
    return null;
  }

  return header.slice(7).trim() || null;
}

async function verifyToken(token) {
  const decoded = await auth.verifyIdToken(token);

  return {
    uid: decoded.uid,
    email: decoded.email || null
  };
}

// Use on routes that REQUIRE a signed-in user (POST, PUT, DELETE).
async function requireAuth(req, res, next) {
  const token = getBearerToken(req);

  if (!token) {
    return res.status(401).json({
      message: "You must be signed in to do this."
    });
  }

  try {
    req.user = await verifyToken(token);
    return next();
  } catch (error) {
    return res.status(401).json({
      message: "Your session is invalid or has expired. Please sign in again."
    });
  }
}

// Use on routes that work for guests but can ALSO use the user if signed in.
async function optionalAuth(req, res, next) {
  const token = getBearerToken(req);

  if (!token) {
    return next();
  }

  try {
    req.user = await verifyToken(token);
    return next();
  } catch (error) {
    return res.status(401).json({
      message: "Your session is invalid or has expired. Please sign in again."
    });
  }
}

module.exports = { requireAuth, optionalAuth };
