const express = require('express');
const router = express.Router();

const movieController = require('../controllers/movieController');
const collections = require('../configurations/collections');
const { requireAuth, optionalAuth } = require('../middleware/authMiddleware');
const validateRecord = require('../middleware/validateRecord');
const mergeForPatch = require('../middleware/mergeforPatch');

const validateMovie = validateRecord(collections.movies);

// GET - Retrieve all movies (public). Add ?owner=me to get only your movies.
router.get('/', optionalAuth, movieController.getAllMovies);

// GET - Retrieve a movie by ID (public)
router.get('/:id', movieController.getMovieById);

// POST - Create a new movie (must be signed in)
router.post('/', requireAuth, validateMovie, movieController.createMovie);

// PUT - Update a movie (must be signed in AND own the movie)
router.put('/:id', requireAuth, validateMovie, movieController.updateMovie);

// PATCH - Partial update of a movie (must be signed in AND own the movie)
router.patch('/:id', requireAuth, mergeForPatch(collections.movies), validateMovie, movieController.updateMovie);

// DELETE - Delete a movie (must be signed in AND own the movie)
router.delete('/:id', requireAuth, movieController.deleteMovie);

module.exports = router;
