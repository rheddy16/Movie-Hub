// One controller that works for EVERY collection (movies, genres, directors,
// actors, reviews, movieActors). It follows the same rules as the website's
// old firestoreService.js:
//  - IDs are sequential (movie1, genre1, review1, ...) using counters/{collection}
//  - a counter never goes down after a delete
//  - every record stores the owner's userId
//  - only the owner can update or delete their record

const { db } = require("../configurations/firebaseConfig");

const COUNTERS_COLLECTION = "counters";

// An error that already knows which HTTP status code to send.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Firestore Timestamps become ISO date strings so they can travel as JSON.
function toJsonValue(value) {
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value.toDate === "function") return value.toDate().toISOString();
  return value;
}

// Converts a Firestore document into a plain object with its id.
function toRecord(snapshot) {
  const record = {};

  for (const [key, value] of Object.entries(snapshot.data())) {
    record[key] = toJsonValue(value);
  }

  record.id = snapshot.id;
  return record;
}

// Firestore document IDs cannot contain "/" and cannot be empty.
function readId(req) {
  const id = String(req.params.id || "").trim();

  if (!id || id.includes("/") || id.length > 100) {
    throw new HttpError(400, "Invalid ID.");
  }

  return id;
}

function sendError(res, error, action) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message });
  }

  console.error(`Error while trying to ${action}:`, error);
  return res.status(500).json({
    message: `Server error while trying to ${action}. Please try again.`
  });
}

function createRecordController(collection) {
  const label = collection.label;
  const lowerLabel = label.toLowerCase();

  // Makes sure related records exist (e.g. the movie's genre and director).
  async function checkReferences(data) {
    const snapshots = await Promise.all(
      collection.references.map((ref) =>
        db.collection(ref.collection).doc(data[ref.field]).get()
      )
    );

    snapshots.forEach((snapshot, index) => {
      if (!snapshot.exists) {
        throw new HttpError(
          400,
          `The selected ${collection.references[index].label} does not exist.`
        );
      }
    });
  }

  // Builds the response body, e.g. { message, movie: {...}, record: {...} }
  function respond(message, record) {
    return { message, [collection.singular]: record, record };
  }

  /**
   * GET /api/<collection>
   *   ?owner=me        -> only the signed-in user's records
   *   ?movieId=movie3  -> filter by an allowed field (see configurations/collections.js)
   */
  const getAll = async (req, res) => {
    try {
      let query = db.collection(collection.name);

      if (req.query.owner === "me") {
        if (!req.user) {
          throw new HttpError(401, "You must be signed in to view your records.");
        }
        query = query.where("userId", "==", req.user.uid);
      }

      for (const field of collection.filters) {
        if (typeof req.query[field] === "string" && req.query[field].trim()) {
          query = query.where(field, "==", req.query[field].trim());
        }
      }

      const snapshot = await query.get();
      return res.json(snapshot.docs.map(toRecord));
    } catch (error) {
      return sendError(res, error, `load ${collection.name}`);
    }
  };

  // GET /api/<collection>/:id
  const getById = async (req, res) => {
    try {
      const id = readId(req);
      const snapshot = await db.collection(collection.name).doc(id).get();

      if (!snapshot.exists) {
        throw new HttpError(404, `${label} not found`);
      }

      return res.json(toRecord(snapshot));
    } catch (error) {
      return sendError(res, error, `load the ${lowerLabel}`);
    }
  };

  // POST /api/<collection>  (signed-in users only)
  const create = async (req, res) => {
    try {
      const uid = req.user.uid;
      const data = req.recordData;

      await checkReferences(data);

      const counterRef = db.collection(COUNTERS_COLLECTION).doc(collection.name);

      const saved = await db.runTransaction(async (transaction) => {
        // STEP 1: Read the persistent counter.
        const counterSnapshot = await transaction.get(counterRef);
        const lastNumber = counterSnapshot.exists
          ? counterSnapshot.data().lastNumber
          : 0;

        if (!Number.isSafeInteger(lastNumber) || lastNumber < 0) {
          throw new HttpError(
            500,
            `The ${collection.name} counter is invalid. Check ${COUNTERS_COLLECTION}/${collection.name} in Firestore.`
          );
        }

        // STEP 2: Generate the next sequential ID.
        const nextNumber = lastNumber + 1;
        const newId = `${collection.prefix}${nextNumber}`;
        const newRef = db.collection(collection.name).doc(newId);

        // STEP 3: Never overwrite an existing record.
        const existing = await transaction.get(newRef);
        if (existing.exists) {
          throw new HttpError(
            409,
            `Cannot create ${newId} because it already exists. Check the ${collection.name} counter.`
          );
        }

        // STEP 4: Save the counter and the record together.
        const record = {
          ...data,
          [collection.idField]: newId,
          userId: uid
        };

        transaction.set(counterRef, { lastNumber: nextNumber });
        transaction.set(newRef, record);

        return { id: newId, record };
      });

      const result = {};
      for (const [key, value] of Object.entries(saved.record)) {
        result[key] = toJsonValue(value);
      }
      result.id = saved.id;

      return res.status(201).json(respond(`${label} created successfully`, result));
    } catch (error) {
      return sendError(res, error, `create the ${lowerLabel}`);
    }
  };

  // PUT /api/<collection>/:id  (owner only)
  const update = async (req, res) => {
    try {
      const id = readId(req);
      const uid = req.user.uid;
      const data = req.recordData;

      await checkReferences(data);

      const ref = db.collection(collection.name).doc(id);

      await db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(ref);

        if (!snapshot.exists) {
          throw new HttpError(404, `${label} not found`);
        }

        if (snapshot.data().userId !== uid) {
          throw new HttpError(403, `You do not have permission to update this ${lowerLabel}.`);
        }

        transaction.update(ref, {
          ...data,
          [collection.idField]: id,
          userId: uid
        });
      });

      const updated = await ref.get();
      return res.json(respond(`${label} updated successfully`, toRecord(updated)));
    } catch (error) {
      return sendError(res, error, `update the ${lowerLabel}`);
    }
  };

  // DELETE /api/<collection>/:id  (owner only). The counter is NOT changed.
  const remove = async (req, res) => {
    try {
      const id = readId(req);
      const uid = req.user.uid;
      const ref = db.collection(collection.name).doc(id);

      const deleted = await db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(ref);

        if (!snapshot.exists) {
          throw new HttpError(404, `${label} not found`);
        }

        if (snapshot.data().userId !== uid) {
          throw new HttpError(403, `You do not have permission to delete this ${lowerLabel}.`);
        }

        transaction.delete(ref);
        return toRecord(snapshot);
      });

      return res.json(respond(`${label} deleted successfully`, deleted));
    } catch (error) {
      return sendError(res, error, `delete the ${lowerLabel}`);
    }
  };

  return { getAll, getById, create, update, remove };
}

module.exports = createRecordController;
