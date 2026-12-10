// Movie controller (kept from the original SIA project).
// It now uses the shared recordController, which saves to Firestore.
const createRecordController = require('./recordController');
const collections = require('../configurations/collections');

const controller = createRecordController(collections.movies);

module.exports = {
  getAllMovies: controller.getAll,
  getMovieById: controller.getById,
  createMovie: controller.create,
  updateMovie: controller.update,
  deleteMovie: controller.remove
};
