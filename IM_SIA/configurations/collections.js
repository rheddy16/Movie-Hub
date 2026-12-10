// One settings object per Firestore collection the API manages.
// The same controller and routes are reused for all of them.

const {
  validateMovie,
  validateGenre,
  validatePerson,
  validateReview,
  validateMovieActor
} = require("../validators/recordValidators");

const collections = {
  movies: {
    name: "movies",            // Firestore collection and URL: /api/movies
    label: "Movie",            // used in messages: "Movie created successfully"
    singular: "movie",         // response key: { movie: {...} }
    prefix: "movie",           // IDs: movie1, movie2, ...
    idField: "movieId",        // the ID is also saved inside the document
    validate: validateMovie,
    references: [              // related records that must exist
      { field: "genreId", collection: "genres", label: "genre" },
      { field: "directorId", collection: "directors", label: "director" }
    ],
    filters: ["genreId", "directorId"] // allowed ?field=value filters
  },

  genres: {
    name: "genres",
    label: "Genre",
    singular: "genre",
    prefix: "genre",
    idField: "genreId",
    validate: validateGenre,
    references: [],
    filters: []
  },

  directors: {
    name: "directors",
    label: "Director",
    singular: "director",
    prefix: "director",
    idField: "directorId",
    validate: validatePerson,
    references: [],
    filters: []
  },

  actors: {
    name: "actors",
    label: "Actor",
    singular: "actor",
    prefix: "actor",
    idField: "actorId",
    validate: validatePerson,
    references: [],
    filters: []
  },

  reviews: {
    name: "reviews",
    label: "Review",
    singular: "review",
    prefix: "review",
    idField: "reviewId",
    validate: validateReview,
    references: [
      { field: "movieId", collection: "movies", label: "movie" }
    ],
    filters: ["movieId"]
  },

  movieActors: {
    name: "movieActors",
    label: "Cast assignment",
    singular: "movieActor",
    prefix: "movieActor",
    idField: "movieActorId",
    validate: validateMovieActor,
    references: [
      { field: "movieId", collection: "movies", label: "movie" },
      { field: "actorId", collection: "actors", label: "actor" }
    ],
    filters: ["movieId", "actorId"]
  }
};

module.exports = collections;
