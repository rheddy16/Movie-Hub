// Validation rules for every collection.
// They match the checks in the website's Database Management page.
// Each function returns { data, errors }. Only the fields listed here are saved,
// so nobody can send their own "userId" or ID field.

function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === "";
}

// Small helper that collects clean data and error messages.
function createChecker(body) {
  const data = {};
  const errors = [];

  return {
    data,
    errors,

    text(field, label, { required = true, max = 500 } = {}) {
      const value = body[field];

      if (isBlank(value)) {
        if (required) errors.push(`${label} is required.`);
        else data[field] = "";
        return;
      }

      const clean = String(value).trim();
      if (clean.length > max) errors.push(`${label} must be ${max} characters or less.`);
      data[field] = clean;
    },

    // IDs of related records, e.g. genreId: "genre1"
    reference(field, label) {
      const value = body[field];

      if (isBlank(value)) {
        errors.push(`${label} is required (${field}).`);
        return;
      }

      const clean = String(value).trim();
      if (clean.includes("/") || clean.length > 100) errors.push(`${label} ID is invalid.`);
      data[field] = clean;
    },

    number(field, message, { min = -Infinity, max = Infinity, integer = false, aboveMin = false } = {}) {
      const value = body[field];
      const number = isBlank(value) ? NaN : Number(value);

      const valid =
        Number.isFinite(number) &&
        (!integer || Number.isInteger(number)) &&
        (aboveMin ? number > min : number >= min) &&
        number <= max;

      if (!valid) errors.push(message);
      data[field] = number;
    },

    boolean(field, label, alias) {
      let value = body[field];
      if (value === undefined && alias) value = body[alias];

      if (value === true || value === "true") data[field] = true;
      else if (value === false || value === "false" || value === undefined || value === null) data[field] = false;
      else errors.push(`${label} must be true or false.`);
    },

    url(field, label) {
      const value = body[field];

      if (isBlank(value)) {
        data[field] = "";
        return;
      }

      const clean = String(value).trim();

      try {
        const url = new URL(clean);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error();
      } catch {
        errors.push(`${label} must be a valid http or https link.`);
      }

      data[field] = clean;
    },

    // Accepts an ISO date string (e.g. "2026-12-09T04:00:00.000Z").
    // Saved as a JavaScript Date, which Firestore stores as a Timestamp.
    date(field, label, { defaultToNow = false } = {}) {
      const value = body[field];

      if (isBlank(value)) {
        if (defaultToNow) data[field] = new Date();
        else errors.push(`${label} is required.`);
        return;
      }

      const date = new Date(value);
      if (Number.isNaN(date.getTime())) errors.push(`${label} is not a valid date.`);
      else data[field] = date;
    }
  };
}

const currentYear = () => new Date().getFullYear();

function validateMovie(body) {
  const check = createChecker(body);
  check.text("title", "Movie Title", { max: 200 });
  check.text("description", "Description", { required: false, max: 5000 });
  check.number("releaseYear", `Release Year must be a whole number between 1888 and ${currentYear() + 10}.`, { min: 1888, max: currentYear() + 10, integer: true });
  check.reference("genreId", "Genre");
  check.reference("directorId", "Director");
  check.number("duration", "Duration must be a number greater than 0.", { min: 0, aboveMin: true });
  check.number("rating", "Rating must be a number from 0 to 10.", { min: 0, max: 10 });
  check.boolean("receivedOscar", "Received Oscar", "recievedOscar"); // also accepts the old SIA spelling
  check.url("posterURL", "Poster URL");
  return check;
}

function validateGenre(body) {
  const check = createChecker(body);
  check.text("genreName", "Genre Name", { max: 100 });
  check.text("description", "Description", { required: false, max: 2000 });
  return check;
}

// Directors and actors have the same fields.
function validatePerson(body) {
  const check = createChecker(body);
  check.text("firstName", "First Name", { max: 100 });
  check.text("lastName", "Last Name", { max: 100 });
  check.text("nationality", "Nationality", { max: 100 });
  check.number("birthyear", "Enter a valid birth year.", { min: 0, max: currentYear(), integer: true });
  return check;
}

function validateReview(body) {
  const check = createChecker(body);
  check.reference("movieId", "Movie");
  check.text("reviewerName", "Reviewer Name", { max: 100 });
  check.number("rating", "Review rating must be between 0 and 10.", { min: 0, max: 10 });
  check.text("comment", "Comment", { max: 2000 });
  check.date("reviewDate", "Review Date", { defaultToNow: true });
  return check;
}

function validateMovieActor(body) {
  const check = createChecker(body);
  check.reference("movieId", "Movie");
  check.reference("actorId", "Actor");
  check.text("characterName", "Character Name", { max: 100 });
  return check;
}

module.exports = {
  validateMovie,
  validateGenre,
  validatePerson,
  validateReview,
  validateMovieActor
};
