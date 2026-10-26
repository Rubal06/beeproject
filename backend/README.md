# Restaurant Vibe Picker Backend

This folder contains the Node.js/Express backend for the Restaurant Vibe Picker. It serves restaurant and authentication APIs backed by MongoDB. It is independent of the existing frontend.

## Requirements

Install a current Node.js release with npm.

## Setup

From this folder, install the declared dependencies:

```powershell
npm install
```

This installs Express, Mongoose, dotenv, bcrypt, jsonwebtoken, CORS, and the local development dependency Nodemon. The lockfile records the resolved package versions.

## MongoDB configuration

Use a local MongoDB service or a MongoDB Atlas cluster. Copy the safe template to a local environment file:

```powershell
Copy-Item .env.example .env
```

For local MongoDB, the template URI targets `mongodb://127.0.0.1:27017/restaurant_vibe_picker`; make sure the local database service is running. For Atlas, replace `MONGODB_URI` in `.env` with the cluster connection string, for example:

```text
mongodb+srv://<username>:<password>@<cluster-host>/restaurant_vibe_picker?retryWrites=true&w=majority
```

Use your own credentials only in local `.env`, URL-encode special characters in passwords, and configure the Atlas database user and network access list. Replace the example `JWT_SECRET` with a cryptographically random value of at least 32 characters and replace `OWNER_REGISTRATION_CODE` with a separate random invitation secret of at least 16 characters. The application rejects the published placeholder values; provide the invitation code only when registering an owner. Never put real credentials in `.env.example` or commit `.env`; `.env` is ignored by Git and loaded by the server using dotenv.

## Run the backend

```powershell
npm start
```

The server connects to MongoDB before listening on port `3001` by default. Set `PORT` in `.env` or the process environment to use another port. For automatic restarts during development, run:

```powershell
npm run dev
```

Check JavaScript syntax with:

```powershell
npm run check
```

Run the automated API tests with:

```powershell
npm test
```

These automated tests mock the Mongoose model, so they do not require MongoDB and do not verify a real connection. After configuring `MONGODB_URI`, run `npm start` to verify the database connection and API. Normal startup never inserts sample data.

## Restore original restaurants

The ten original records recovered from Git history are in `src/data/legacyRestaurants.js`. Startup does not import them. Inspect the configured target without displaying the URI, then run the default dry-run with the confirmed database name. If the URI omits a database path and no `dbName` option is passed, the target is MongoDB's default `test` database:

```powershell
npm run import:legacy -- --inspect-target
npm run import:legacy -- --expected-database <database-name>
```

The dry-run reports proposed inserts, matches, and skipped invalid records without writing. Only after reviewing the target and counts, explicitly perform the insert-only migration:

```powershell
npm run import:legacy -- --expected-database <database-name> --apply
```

The import uses stable `legacyId`/`legacyKey` matching and exact name+cuisine fallback; reruns do not duplicate or update matched records. Existing sample or user-created documents are never deleted or overwritten. Numeric legacy IDs remain in the private `legacyId` field; API routes continue using Mongo ObjectIds. Original `ownerEmail` values are retained as data, but no `ownerId` is assigned from email, so a trusted administrator must link owners separately if those restaurants need owner editing.

## API endpoints

- `GET /api/health` returns backend health status.
- `POST /api/auth/register` creates a customer account by default and returns a one-hour bearer JWT. Owner registration requires `role: "owner"` and the configured `ownerRegistrationCode`. Other roles, including `admin`, are rejected.
- `POST /api/auth/login` verifies the password and returns a bearer JWT.
- `GET /api/auth/me` requires `Authorization: Bearer <token>` and returns the current user.
- `GET /api/restaurants` returns the restaurant list. Optional filters: `vibe` (case-insensitive exact match), `cuisine` (case-insensitive substring), `maxBudget`, `minRating`, and `search` (matches name, cuisine, vibe, description, address, tags, dishes, menu items, and review text).
- `GET /api/restaurants/:id` returns one restaurant.
- `POST /api/restaurants` creates a restaurant for the authenticated owner; the server assigns its ID and ownerId.
- `PUT /api/restaurants/:id`, `PATCH /api/restaurants/:id`, and `DELETE /api/restaurants/:id` require an owner JWT and the document's matching ownerId. Owners may update profile/menu fields, but cannot change review history, aggregate rating, owner identity, or IDs.

Successful responses use `{ "success": true, "data": ... }`. Errors use `{ "success": false, "error": { "code": ..., "message": ... } }`. Invalid IDs, filters, or request data return `400`; missing restaurants return `404`.
MongoDB document IDs are exposed as the string field `id`; use an `id` returned by the API in detail, update, and delete paths. The Mongo `_id` field is not accepted from clients or exposed in responses.

### Example requests

```http
GET /api/restaurants?vibe=chill&maxBudget=600&minRating=4.5
GET /api/restaurants?search=noodles
GET /api/restaurants/64b7f0a0e3c2a9d6f1b2c3d4
```

```http
POST /api/restaurants
Content-Type: application/json

{
	"name": "Harbor Noodle House",
	"cuisine": "Japanese",
	"vibe": "chill",
	"budget": 650,
	"rating": 4.5,
	"description": "Fresh noodles and a quiet dining room.",
	"location": {
		"lat": 40.72,
		"lng": -74.01,
		"address": "10 Harbor Street"
	},
	"tags": ["Noodles", "Quiet"],
	"dishes": [{ "name": "Shoyu Ramen", "price": 520 }],
	"menu": [{ "name": "Shoyu Ramen", "price": 520 }],
	"reviews": []
}
```

```http
PUT /api/restaurants/64b7f0a0e3c2a9d6f1b2c3d4
Content-Type: application/json

{
	"name": "Harbor Noodle House",
	"cuisine": "Japanese",
	"vibe": "chill",
	"budget": 700,
	"rating": 4.6
}
```

```http
PATCH /api/restaurants/64b7f0a0e3c2a9d6f1b2c3d4
Content-Type: application/json

{
	"budget": 725,
	"location": { "address": "12 Harbor Street" }
}
```

```http
DELETE /api/restaurants/64b7f0a0e3c2a9d6f1b2c3d4
```

Old backend demo records, if already present, remain untouched. New application startup does not insert records. Restaurant changes persist in MongoDB across server restarts. The server does not start if `MONGODB_URI` or a valid `JWT_SECRET` is missing, or if the database connection fails.

Passwords are stored as bcrypt hashes and omitted from user responses. JWTs contain the user ID, issuer, audience, and expiry; protected requests reload the user from MongoDB so role changes or deleted accounts take effect immediately. The browser keeps the token in sessionStorage, sends it through the Authorization header, and clears it on 401 responses.

Example customer registration:

```http
POST /api/auth/register
Content-Type: application/json

{
	"name": "Avery Customer",
	"email": "avery@example.test",
	"password": "a-long-unique-passphrase"
}
```

Example authenticated current-user request:

```http
GET /api/auth/me
Authorization: Bearer <token-returned-by-register-or-login>
```

## Environment variables

`.env.example` is a committed template containing safe placeholder configuration for `PORT` and a local MongoDB URI. A local `.env` file contains machine-specific settings and is ignored by Git. The server loads `.env` automatically. Never commit real credentials or secrets.

`FRONTEND_ORIGIN` may be set to a comma-separated list of trusted frontend origins. Local Live Server origins on port 5500 are allowed by default. The frontend API base URL is centralized in `js/api.js`; deployments can set `window.RESTAURANT_VIBE_API_BASE_URL` before loading that script. For local development, run `npm start` from `backend/`, then serve the project root with VS Code Live Server on port 5500 and open `index.html` through that server rather than `file://`.

## Authenticated user features

- `GET /api/users/me/favorites` lists the current user's saved restaurants.
- `POST /api/users/me/favorites/:restaurantId` saves a restaurant for the current user.
- `DELETE /api/users/me/favorites/:restaurantId` removes it.
- `GET /api/restaurants/:id/reviews/me` returns the current user's rating, if any.
- `PUT /api/restaurants/:id/reviews/me` creates or replaces the current user's 1–5 star rating and optional comment. Aggregate restaurant rating is recalculated from reviews.
- `GET /api/restaurants/mine` lists restaurants explicitly linked to the authenticated owner.
- Restaurant creation/update/deletion requires an owner JWT and a matching MongoDB `ownerId`.

Restaurant writes require an owner JWT and a matching MongoDB `ownerId`; `ownerEmail` is informational and is not trusted for authorization. Existing legacy restaurant documents without `ownerId` must be linked by a trusted database administrator before owners can edit them. The API does not automatically claim legacy records from an email address. Owner restaurant changes are limited to profile/menu fields; clients cannot set review history or aggregate ratings.

The map module remains disconnected: the current pages do not contain a map element or load Leaflet, so this integration does not claim map behavior is connected.
