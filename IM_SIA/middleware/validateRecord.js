// Runs the validation rules of a collection before POST and PUT.
// If something is wrong, the request stops here with a 400 error.

function validateRecord(collection) {
  return (req, res, next) => {
    const body = req.body;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({
        message: `Request body must be a JSON object with the ${collection.label.toLowerCase()} information.`
      });
    }

    const { data, errors } = collection.validate(body);

    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    req.recordData = data; // clean data for the controller
    return next();
  };
}

module.exports = validateRecord;
