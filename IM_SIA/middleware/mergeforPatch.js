// Para sa PATCH: kinukuha muna ang kasalukuyang record, tapos pinagsasama
// ito sa ipinadalang fields. Pagkatapos, dadaan ito sa normal na validation.
const { db } = require("../configurations/firebaseConfig");

function mergeForPatch(collection) {
  return async (req, res, next) => {
    try {
      const body = req.body;

      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return res.status(400).json({
          message: `Request body must be a JSON object with the ${collection.label.toLowerCase()} information.`
        });
      }

      const snapshot = await db.collection(collection.name).doc(req.params.id).get();

      if (!snapshot.exists) {
        return res.status(404).json({ message: `${collection.label} not found` });
      }

      const existing = snapshot.data();

      if (existing.userId !== req.user.uid) {
        return res.status(403).json({
          message: `You do not have permission to update this ${collection.label.toLowerCase()}.`
        });
      }

      // Gawing ISO string ang mga Firestore Timestamp (hal. reviewDate)
      for (const key of Object.keys(existing)) {
        if (existing[key] && typeof existing[key].toDate === "function") {
          existing[key] = existing[key].toDate().toISOString();
        }
      }

      req.body = { ...existing, ...body };
      return next();
    } catch (error) {
      console.error("PATCH merge error:", error);
      return res.status(500).json({ message: "Server error while preparing the update. Please try again." });
    }
  };
}

module.exports = mergeForPatch;