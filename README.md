# IM101 Movie API

This API allows you to manage movies, genres, directors, actors, the cast of each movie, and movie reviews.

The API is available at `http://localhost:3000`.

It uses **Express** and **Firebase Admin (Firestore)**. You can test the endpoints using Postman.

## Table of Contents

- [Getting Started](#getting-started)
- [API Authentication](#api-authentication)
- [Endpoints](#endpoints)
  - [Status](#status)
  - [Movies](#movies)
  - [Genres](#genres)
  - [Directors](#directors)
  - [Actors](#actors)
  - [Movie Actors](#movie-actors)
  - [Reviews](#reviews)
- [Create and Attach to an Existing Movie](#create-and-attach-to-an-existing-movie)
- [Relationships](#relationships)
- [Status Codes](#status-codes)

A simple guide to the Movie Hub REST API. This project provides a React + Vite website and an Express REST API connected to Firebase Authentication and Cloud Firestore.

## Base URLs

| Service | Local URL |
|---|---|
| React website | `http://localhost:5173` |
| REST API | `http://localhost:3000` |

The API base URL is `http://localhost:3000` when running locally. Replace it with your deployed backend URL when hosted.

## Features

- View movies, genres, directors, actors, reviews, and movie cast assignments.
- Create, update, and delete records when signed in.
- Retrieve all records or a single record by ID.
- Filter movies, reviews, and cast assignments.
- Automatically generate sequential IDs such as `movie1`, `genre1`, and `review1`.
- Verify signed-in users with Firebase Authentication ID tokens.
- Store application records in Cloud Firestore.

## Endpoints

### Status

### Check server status

`GET /`

Returns a message indicating whether the API server is running.

Example response:

```json
{
  "message": "SIA101 REST API Server is running!",
  "status": "Online"
}
```

### Check API and Firestore connection

`GET /api/health`

Returns the server and Firestore connection status.

Example response when connected:

```json
{
  "status": "Online",
  "firestore": "Connected"
}
```

### List available API collections

`GET /api`

Returns the available collection endpoints and health-check route.

## Collections

| Collection | Endpoint | Generated ID example | Supported filters |
|---|---|---|---|
| Movies | `/api/movies` | `movie1` | `genreId`, `directorId` |
| Genres | `/api/genres` | `genre1` | None |
| Directors | `/api/directors` | `director1` | None |
| Actors | `/api/actors` | `actor1` | None |
| Reviews | `/api/reviews` | `review1` | `movieId` |
| Movie cast assignments | `/api/movieActors` | `movieActor1` | `movieId`, `actorId` |

All six collections support the standard operations below.

### Movies, Genres, Directors, Actors, Movie Actors, and Reviews

#### Get all records

`GET /api/{collection}`

Returns all records from the selected collection. This endpoint is public.

Examples:

```http
GET /api/movies
GET /api/genres
GET /api/actors
```

Optional query parameters:

- `owner=me` — returns only records owned by the signed-in user. Authentication is required.
- Movies: `genreId`, `directorId`
- Reviews: `movieId`
- Movie cast assignments: `movieId`, `actorId`

Example:

```http
GET /api/movies?genreId=genre1
```

#### Get a single record

`GET /api/{collection}/{id}`

Returns one record using its ID. This endpoint is public.

Example:

```http
GET /api/movies/movie1
```

#### Create a record

`POST /api/{collection}`

Creates a record. Authentication is required. The API generates the record ID; do not provide your own ID or `userId`.

Request headers:

```http
Content-Type: application/json
Authorization: Bearer YOUR_FIREBASE_ID_TOKEN
```

Example movie request:

```http
POST /api/movies
```

```json
{
  "title": "Example Movie",
  "description": "An example movie description.",
  "releaseYear": 2024,
  "genreId": "genre1",
  "directorId": "director1",
  "duration": 120,
  "rating": 8.5,
  "receivedOscar": false,
  "posterURL": "https://example.com/poster.jpg"
}
```

Example success response shape:

```json
{
  "message": "Movie created successfully",
  "movie": {
    "title": "Example Movie",
    "movieId": "movie1"
  },
  "record": {
    "title": "Example Movie",
    "movieId": "movie1"
  }
}
```

The actual record also contains the validated fields and the authenticated owner's `userId`.

#### Update a record

`PUT /api/{collection}/{id}`

Replaces the editable record data with the submitted validated fields. Authentication is required, and only the record owner can update it.

Example:

```http
PUT /api/movies/movie1
```

```json
{
  "title": "Updated Movie Title",
  "description": "Updated description.",
  "releaseYear": 2024,
  "genreId": "genre1",
  "directorId": "director1",
  "duration": 125,
  "rating": 9,
  "receivedOscar": true,
  "posterURL": "https://example.com/updated-poster.jpg"
}
```

#### Partially update a record

`PATCH /api/{collection}/{id}`

Updates selected fields. Authentication is required, and only the record owner can update it. The API merges the submitted fields with the existing record before validation.

Example:

```http
PATCH /api/movies/movie1
```

```json
{
  "rating": 9.2
}
```

#### Delete a record

`DELETE /api/{collection}/{id}`

Deletes a record. Authentication is required, and only the record owner can delete it.

Example:

```http
DELETE /api/movies/movie1
```

The request body is empty. Deleting a record does not lower or reset the collection's sequential ID counter.

## Authentication

The API uses Firebase Authentication. Sign in through the website, obtain the current Firebase ID token, and send it in the request header:

```http
Authorization: Bearer YOUR_FIREBASE_ID_TOKEN
```

Authentication is required for:

- Creating records (`POST`)
- Updating records (`PUT` and `PATCH`)
- Deleting records (`DELETE`)
- Requesting only your own records with `?owner=me`

Reading public records does not require a token. When a token is supplied to a public collection-list request, the API can use it for the `owner=me` filter.

The API does not provide a separate API-client registration endpoint. User sign-in is handled by Firebase Authentication in the React application.

## Record fields and validation

The API validates incoming data and saves only the fields allowed for each record type.

### Movie

| Field | Type | Requirement |
|---|---|---|
| `title` | String | Required; maximum 200 characters |
| `description` | String | Optional; maximum 5,000 characters |
| `releaseYear` | Integer | Required; 1888 through current year + 10 |
| `genreId` | String | Required; must reference an existing genre |
| `directorId` | String | Required; must reference an existing director |
| `duration` | Number | Required; greater than 0 |
| `rating` | Number | Required; 0 to 10 |
| `receivedOscar` | Boolean | Optional; defaults to false |
| `posterURL` | URL string | Optional; if supplied, must be a valid HTTP or HTTPS URL |

The older spelling `recievedOscar` is also accepted as an input alias.

### Genre

| Field | Type | Requirement |
|---|---|---|
| `genreName` | String | Required; maximum 100 characters |
| `description` | String | Optional; maximum 2,000 characters |

### Director and Actor

Both use the same fields.

| Field | Type | Requirement |
|---|---|---|
| `firstName` | String | Required; maximum 100 characters |
| `lastName` | String | Required; maximum 100 characters |
| `nationality` | String | Required; maximum 100 characters |
| `birthyear` | Integer | Required; from 0 through current year |

### Review

| Field | Type | Requirement |
|---|---|---|
| `movieId` | String | Required; must reference an existing movie |
| `reviewerName` | String | Required; maximum 100 characters |
| `rating` | Number | Required; 0 to 10 |
| `comment` | String | Required; maximum 2,000 characters |
| `reviewDate` | Date string | Optional; defaults to the current date and time |

Send `reviewDate` as an ISO date string, for example `2026-12-11T02:00:00.000Z`.

### Movie cast assignment

| Field | Type | Requirement |
|---|---|---|
| `movieId` | String | Required; must reference an existing movie |
| `actorId` | String | Required; must reference an existing actor |
| `characterName` | String | Required; maximum 100 characters |

## Example: Create a review

```http
POST /api/reviews
Content-Type: application/json
Authorization: Bearer YOUR_FIREBASE_ID_TOKEN
```

```json
{
  "movieId": "movie1",
  "reviewerName": "Alex",
  "rating": 9,
  "comment": "Great movie!",
  "reviewDate": "2026-12-11T02:00:00.000Z"
}
```

## Error responses

The API returns a JSON response with a `message` describing the problem. Common HTTP status codes include:

| Status | Meaning |
|---|---|
| `400` | Invalid request data, invalid JSON, or a referenced record does not exist |
| `401` | Authentication is missing or the Firebase token is invalid or expired |
| `403` | The signed-in user does not own the record |
| `404` | The requested record or route was not found |
| `409` | A generated record ID already exists |
| `413` | The request body is too large |
| `500` | Unexpected server error |
| `503` | The server is running but cannot connect to Firestore |

Example error:

```json
{
  "message": "You must be signed in to do this."
}
```

## Getting Started

### Backend

Open a terminal in the `IM_SIA` folder and run:

```bash
npm install
npm run dev
```

The API will run at `http://localhost:3000`.

### Frontend

Open another terminal in the `AbrilFirebase_Cleaned` folder and run:

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Installation and local setup

### Requirements

- Node.js 20 or later
- npm
- A Firebase project with Cloud Firestore and Firebase Authentication configured

### 1. Start the backend

Open a terminal and go to the `IM_SIA` folder:

```bash
cd IM_SIA
npm install
```

Configure Firebase Admin credentials. For local development, place your private service-account key at:

```text
IM_SIA/credentials/serviceAccountKey.json
```

Do not commit this file or share it publicly.

Start the API:

```bash
npm run dev
```

The backend runs at `http://localhost:3000`.

You can check it by opening `http://localhost:3000/api/health`.

### 2. Start the React website

Open a second terminal and go to `AbrilFirebase_Cleaned`:

```bash
cd AbrilFirebase_Cleaned
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

During local development, the Vite configuration forwards `/api` requests to the backend at `http://localhost:3000`.

## Project structure

```text
Abril_MovieHub_SIA_Integrated/
├── AbrilFirebase_Cleaned/     # React + Vite frontend
│   └── src/
│       ├── components/        # Authentication and database UI
│       ├── configuration/     # Firebase client configuration
│       ├── services/          # REST API and data services
│       ├── App.jsx
│       └── main.jsx
└── IM_SIA/                    # Express REST API
    ├── configurations/        # Firebase Admin and collection settings
    ├── controllers/           # Database operations
    ├── credentials/           # Private Firebase credentials (do not commit)
    ├── middleware/            # Authentication and validation
    ├── routes/                # API routes
    ├── validators/            # Record validation rules
    └── server.js
```

## Deployment notes

- Set `VITE_API_URL` in the frontend's production environment to the deployed backend URL, without a trailing slash.
- Configure `PORT` and `ALLOWED_ORIGINS` for the backend hosting provider as needed.
- Set `FIREBASE_SERVICE_ACCOUNT` as a private environment variable on the backend host when using the service-account JSON as an environment variable.
- Never place Firebase Admin credentials in the React frontend or publish them in a public GitHub repository.
- Configure the allowed CORS origins to include the deployed frontend domain.

## Security notice

**Important:** The uploaded ZIP archive contains a Firebase service-account credential file. Treat that credential as exposed. Before publishing this project to GitHub, remove the credential file from the repository, revoke/delete the exposed service-account key in Google Cloud IAM, and generate a new private key. Store the replacement only in a secure local location or your backend hosting provider's secret environment variables. Also check Git history before making the repository public; deleting a key from the latest commit does not remove it from earlier commits.

---

This documentation follows the API routes, collection configuration, validation rules, and setup notes found in the supplied project archive and Simple Books API reference format.


## Create and Attach to an Existing Movie

To attach an actor to an existing movie, create a movie cast assignment using the `movieActors` collection. Provide the existing movie ID and actor ID.

Example:

```http
POST /api/movieActors
Authorization: Bearer YOUR_FIREBASE_ID_TOKEN
Content-Type: application/json
```

```json
{
  "movieId": "movie1",
  "actorId": "actor1",
  "characterName": "Main Character"
}
```

The API checks that both the movie and actor exist before saving the cast assignment.

## Relationships

- A **movie** references one existing genre and one existing director.
- A **review** references one existing movie.
- A **movie cast assignment** references one existing movie and one existing actor.
- Directors and actors are stored in their own collections.
- Each created record is associated with the authenticated user's `userId`.

## Status Codes

| Status Code | Description |
|---|---|
| `200` | Request completed successfully. |
| `201` | A record was created successfully. |
| `400` | The request data is invalid or a related record does not exist. |
| `401` | Authentication is missing or the Firebase token is invalid or expired. |
| `403` | The signed-in user does not own the record. |
| `404` | The requested record or route was not found. |
| `409` | A generated record ID already exists. |
| `413` | The request body is too large. |
| `500` | An unexpected server error occurred. |
| `503` | The server cannot connect to Firestore. |
