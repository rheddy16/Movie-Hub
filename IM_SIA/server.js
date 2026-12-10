const express = require('express');
const cors = require('cors');
const movieRoutes = require('./routes/movieRoutes');
const createRecordRouter = require('./routes/recordRoutes');
const collections = require('./configurations/collections');
const { db } = require('./configurations/firebaseConfig');

const app = express();

// Hosting services (like Render) give us the port through process.env.PORT.
const PORT = process.env.PORT || 3000;

// Websites that are allowed to call this API.
// You can override this list with the ALLOWED_ORIGINS environment variable
// (comma-separated, e.g. "https://my-site.web.app,http://localhost:5173").
const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'https://my-react-app-11880.web.app',
  'https://my-react-app-11880.firebaseapp.com'
];

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
  : DEFAULT_ALLOWED_ORIGINS;

app.use(cors({
  origin(origin, callback) {
    // Requests without an Origin (Postman, curl, the browser address bar) are allowed.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    // Other websites get no CORS headers, so the browser blocks them.
    return callback(null, false);
  }
}));

app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => {
  res.json({
    message: 'SIA101 REST API Server is running!',
    status: 'Online'
  });
});

// Health check: confirms the server AND the Firestore connection are working.
app.get('/api/health', async (req, res) => {
  try {
    await db.listCollections();
    res.json({ status: 'Online', firestore: 'Connected' });
  } catch (error) {
    console.error('Firestore health check failed:', error.message);
    res.status(503).json({
      status: 'Online',
      firestore: 'Disconnected',
      message: 'The server is running but cannot reach Firestore. Check the service account credentials.'
    });
  }
});

// List of all endpoints (open http://localhost:3000/api in the browser)
app.get('/api', (req, res) => {
  res.json({
    message: 'Movie Hub REST API',
    endpoints: Object.keys(collections).map((name) => `/api/${name}`),
    health: '/api/health'
  });
});

// Movies use the original SIA route file
app.use('/api/movies', movieRoutes);

// Every other collection uses the same routes and controller
app.use('/api/genres', createRecordRouter(collections.genres));
app.use('/api/directors', createRecordRouter(collections.directors));
app.use('/api/actors', createRecordRouter(collections.actors));
app.use('/api/reviews', createRecordRouter(collections.reviews));
app.use('/api/movieActors', createRecordRouter(collections.movieActors));

// Unknown routes
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central error handler (bad JSON, unexpected errors)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body.' });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large.' });
  }

  console.error('Unexpected server error:', err);
  return res.status(500).json({ message: 'Unexpected server error.' });
});

// Start the server only when this file is run directly (node server.js).
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
