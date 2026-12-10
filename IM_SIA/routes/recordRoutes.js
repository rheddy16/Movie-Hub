// Creates the 5 REST routes for any collection.
const express = require('express');

const createRecordController = require('../controllers/recordController');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');
const validateRecord = require('../middleware/validateRecord');
const mergeForPatch = require('../middleware/mergeforPatch');

function createRecordRouter(collection) {
  const router = express.Router();
  const controller = createRecordController(collection);

  // GET - Retrieve all records (public). Add ?owner=me for only your records.
  router.get('/', optionalAuth, controller.getAll);

  // GET - Retrieve one record by ID (public)
  router.get('/:id', controller.getById);

  // POST - Create a record (must be signed in)
  router.post('/', requireAuth, validateRecord(collection), controller.create);

  // PUT - Update a record (must be signed in AND own it)
  router.put('/:id', requireAuth, validateRecord(collection), controller.update);

  // PATCH - Partial update (must be signed in AND own it)
  router.patch('/:id', requireAuth, mergeForPatch(collection), validateRecord(collection), controller.update);

  // DELETE - Delete a record (must be signed in AND own it)
  router.delete('/:id', requireAuth, controller.remove);

  return router;
}

module.exports = createRecordRouter;
