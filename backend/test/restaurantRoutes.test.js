const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const path = require("node:path");
const { test } = require("node:test");
const app = require("../src/app");
const Restaurant = require("../src/models/Restaurant");
const User = require("../src/models/User");
const { connectToDatabase, sanitizeConnectionError, describeMongoConnection, getDatabaseTargetInfo } = require("../src/config/database");
const { repairMisnamedOwnerIdFields, describeOwnerIdFieldRepair } = require("../src/lib/ownerIdFieldRepair");

test("Restaurant schema exposes Mongo IDs as id without _id", function () {
  const document = new Restaurant({
    name: "Schema Test Cafe",
    cuisine: "Cafe",
    vibe: "chill",
    budget: 100,
    rating: 4
  });
  const json = document.toJSON();

  assert.equal(json.id, document._id.toString());
  assert.equal(Object.hasOwn(json, "_id"), false);
  assert.deepEqual(json.location, { lat: 0, lng: 0, address: "" });
});

test("normal database connection does not insert sample restaurants", async function () {
  const originalConnect = mongoose.connect;
  const originalCountDocuments = Restaurant.countDocuments;
  let countQueryCalled = false;

  try {
    mongoose.connect = async function () {
      return mongoose;
    };
    Restaurant.countDocuments = async function () {
      countQueryCalled = true;
      throw new Error("startup must not inspect or seed the restaurant collection");
    };

    await connectToDatabase("mongodb://127.0.0.1:27017/no-seed-test");
    assert.equal(countQueryCalled, false);
  } finally {
    mongoose.connect = originalConnect;
    Restaurant.countDocuments = originalCountDocuments;
  }
});

test("database connection fails clearly when MONGODB_URI is missing", async function () {
  await assert.rejects(connectToDatabase(""), /MONGODB_URI is not configured/);
});

test("MongoDB diagnostics redact URI and username/password credentials", function () {
  const uri = "mongodb+srv://course-user:secret%40password@cluster.example.test/app";
  const error = {
    message: "Authentication failed for course-user with secret@password at mongodb+srv://course-user:secret%40password@cluster.example.test/app"
  };
  const sanitized = sanitizeConnectionError(error, uri);

  assert.match(sanitized, /Authentication failed/);
  assert.doesNotMatch(sanitized, /course-user|secret|cluster\.example\.test|mongodb\+srv/i);
  assert.match(sanitized, /REDACTED/);

  const description = describeMongoConnection("mongodb+srv://course-user:secret%40password@cluster.example.test/test");
  assert.equal(description, "Connected to remote MongoDB database 'test'.");
  assert.doesNotMatch(description, /course-user|secret%40password|mongodb\+srv/i);
  assert.deepEqual(getDatabaseTargetInfo(uri), { databaseName: "app", targetType: "remote" });
});

test("repairs lowercase ownerid field name without logging credentials", async function () {
  const aliceId = new mongoose.Types.ObjectId("6adf6c38626ea015816fa486");
  const documents = [
    { _id: new mongoose.Types.ObjectId("6adf003d391d8fa6218b4661"), name: "Golden Wok Noodle Lab", ownerid: aliceId },
    { _id: new mongoose.Types.ObjectId(), name: "Already Linked Cafe", ownerId: aliceId, ownerid: aliceId }
  ];

  const connection = {
    collection: function (name) {
      assert.equal(name, "restaurants");
      return {
        updateMany: async function (filter, update) {
          let modifiedCount = 0;
          documents.forEach(function (document) {
            const hasLower = Object.prototype.hasOwnProperty.call(document, "ownerid");
            const hasCanonical = Object.prototype.hasOwnProperty.call(document, "ownerId");
            if (update.$rename && filter.ownerid && filter.ownerId && hasLower && !hasCanonical) {
              document.ownerId = document.ownerid;
              delete document.ownerid;
              modifiedCount += 1;
            } else if (update.$unset && filter.ownerid && hasLower) {
              delete document.ownerid;
              modifiedCount += 1;
            }
          });
          return { modifiedCount: modifiedCount };
        }
      };
    }
  };

  const result = await repairMisnamedOwnerIdFields(connection);
  assert.equal(result.renamed, 1);
  assert.equal(result.leftoverRemoved, 1);
  assert.equal(documents[0].ownerId.toString(), aliceId.toString());
  assert.equal(Object.hasOwn(documents[0], "ownerid"), false);
  assert.equal(Object.hasOwn(documents[1], "ownerid"), false);
  assert.equal(describeOwnerIdFieldRepair(result), "Normalized restaurant ownerId field name on 1 document(s).");
  assert.equal(describeOwnerIdFieldRepair({ renamed: 0 }), null);
});

const initialRecords = [
  {
    _id: "aaaaaaaaaaaaaaaaaaaaaaaa",
    name: "Sample Garden Kitchen",
    cuisine: "Modern Indian",
    vibe: "chill",
    budget: 550,
    rating: 4.6,
    emoji: "🥗",
    ownerEmail: "owner@example.test",
    image: "",
    colorClass: "card-green",
    sizeClass: "card-standard",
    description: "A sample neighborhood kitchen serving seasonal vegetarian plates.",
    location: { lat: 40.718, lng: -74.001, address: "18 Garden Street, Downtown" },
    tags: ["Vegetarian", "Seasonal", "Outdoor Seating"],
    dishes: [{ name: "Garden Thali", price: 420 }],
    menu: [{ name: "Garden Thali", price: 420 }],
    reviews: [{ user: "Avery", rating: 5, comment: "Fresh ingredients and a relaxed atmosphere." }]
  },
  {
    _id: "6adf003d391d8fa6218b4661",
    name: "Golden Wok Noodle Lab",
    cuisine: "Chinese / Asian Street Food",
    vibe: "quick",
    budget: 500,
    rating: 4.5,
    emoji: "🍜",
    ownerEmail: "alice@goldenwok.com",
    image: "",
    colorClass: "card-green",
    sizeClass: "card-standard",
    description: "Sizzling wok-tossed noodles.",
    location: { lat: 40.728, lng: -74.008, address: "302 Chinatown Arcade, Market District" },
    tags: ["Noodles"],
    dishes: [{ name: "Spicy Dan Dan Noodles", price: 350 }],
    menu: [{ name: "Spicy Dan Dan Noodles", price: 350 }],
    reviews: [{ user: "Wei", rating: 5, comment: "Fast and hot." }]
  },
  {
    _id: "bbbbbbbbbbbbbbbbbbbbbbbb",
    name: "Sample Ember Noodles",
    cuisine: "Chinese",
    vibe: "spicy",
    budget: 400,
    rating: 4.3,
    emoji: "🍜",
    ownerEmail: "noodles@example.test",
    image: "",
    colorClass: "card-coral",
    sizeClass: "card-standard",
    description: "A casual noodle shop with wok-fired dishes and adjustable spice levels.",
    location: { lat: 40.721, lng: -73.998, address: "52 Market Lane, Downtown" },
    tags: ["Noodles", "Quick Bite", "Spicy"],
    dishes: [{ name: "Chili Garlic Noodles", price: 320 }],
    menu: [{ name: "Chili Garlic Noodles", price: 320 }],
    reviews: [{ user: "Morgan", rating: 4, comment: "Fast service and satisfying noodles." }]
  }
];

function copy(value) {
  if (value instanceof mongoose.Types.ObjectId) return new mongoose.Types.ObjectId(value.toString());
  if (Array.isArray(value)) return value.map(copy);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(function ([key, item]) {
      return [key, copy(item)];
    }));
  }
  return value;
}

function valuesAtPath(record, path) {
  return path.split(".").reduce(function (values, key) {
    return values.flatMap(function (value) {
      if (Array.isArray(value)) return value.map(function (item) { return item && item[key]; });
      return value && value[key] !== undefined ? [value[key]] : [];
    });
  }, [record]);
}

function conditionMatches(values, condition) {
  if (condition instanceof RegExp) {
    return values.some(function (value) {
      return typeof value === "string" && condition.test(value);
    });
  }

  if (condition instanceof mongoose.Types.ObjectId) {
    return values.some(function (value) {
      return value instanceof mongoose.Types.ObjectId && value.toString() === condition.toString();
    });
  }

  if (condition && typeof condition === "object" && !Array.isArray(condition)) {
    return Object.entries(condition).every(function ([operator, expected]) {
      return values.some(function (value) {
        if (operator === "$lte") return value <= expected;
        if (operator === "$gte") return value >= expected;
        return false;
      });
    });
  }

  return values.some(function (value) {
    if (value === condition) return true;
    return value && condition && typeof value.toString === "function" && typeof condition.toString === "function"
      && value.toString() === condition.toString();
  });
}

function recordMatches(record, filter) {
  return Object.entries(filter).every(function ([field, condition]) {
    if (field === "$or") {
      return condition.some(function (alternative) {
        return recordMatches(record, alternative);
      });
    }
    return conditionMatches(valuesAtPath(record, field), condition);
  });
}

class FakeRestaurantDocument {
  constructor(record) {
    this.record = copy(record);
  }

  get ownerId() {
    return this.record.ownerId;
  }

  get ownerEmail() {
    return this.record.ownerEmail;
  }

  get rating() {
    return this.record.rating;
  }

  get reviews() {
    return this.record.reviews;
  }

  get image() {
    return this.record.image;
  }

  set image(value) {
    this.record.image = value;
  }

  toObject() {
    return copy(this.record);
  }

  set(values) {
    Object.assign(this.record, copy(values));
  }

  async save() {
    const index = databaseRecords.findIndex(function (record) {
      return record._id.toString() === this.record._id.toString();
    }, this);
    if (index === -1) databaseRecords.push(copy(this.record));
    else databaseRecords[index] = copy(this.record);
    return this;
  }

  toJSON() {
    const result = copy(this.record);
    result.id = result._id.toString();
    delete result._id;
    delete result.ownerId;
    return result;
  }
}

let databaseRecords = [];

function installModelMock() {
  const originals = {
    find: Restaurant.find,
    findById: Restaurant.findById,
    create: Restaurant.create,
    findByIdAndDelete: Restaurant.findByIdAndDelete
  };

  databaseRecords = initialRecords.map(function (record) {
    const copiedRecord = { ...copy(record), _id: new mongoose.Types.ObjectId(record._id) };
    if (record.name === "Sample Garden Kitchen") {
      copiedRecord.ownerId = new mongoose.Types.ObjectId("cccccccccccccccccccccccc");
    }
    if (record.name === "Golden Wok Noodle Lab") {
      copiedRecord.ownerId = new mongoose.Types.ObjectId("6adf6c38626ea015816fa486");
    }
    return copiedRecord;
  });

  Restaurant.find = async function (filter) {
    return databaseRecords.filter(function (record) {
      return recordMatches(record, filter);
    }).map(function (record) {
      return new FakeRestaurantDocument(record);
    });
  };
  Restaurant.findById = async function (id) {
    const record = databaseRecords.find(function (item) { return item._id.toString() === id; });
    return record ? new FakeRestaurantDocument(record) : null;
  };
  Restaurant.create = async function (values) {
    const record = { _id: new mongoose.Types.ObjectId(), ...copy(values) };
    databaseRecords.push(record);
    return new FakeRestaurantDocument(record);
  };
  Restaurant.findByIdAndDelete = async function (id) {
    const index = databaseRecords.findIndex(function (item) { return item._id.toString() === id; });
    if (index === -1) return null;
    return new FakeRestaurantDocument(databaseRecords.splice(index, 1)[0]);
  };

  return function restoreModel() {
    Object.assign(Restaurant, originals);
  };
}

test("restaurant API works with a mocked Mongoose model", async function (suite) {
  const restoreModel = installModelMock();
  const originalFindUser = User.findById;
  const originalJwtSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "restaurant-api-test-secret-at-least-32-bytes";
  const ownerUser = {
    _id: new mongoose.Types.ObjectId("cccccccccccccccccccccccc"),
    name: "Catalog Owner",
    email: "owner@example.test",
    role: "owner"
  };
  const aliceUser = {
    _id: new mongoose.Types.ObjectId("6adf6c38626ea015816fa486"),
    name: "Alice",
    email: "alice@goldenwok.com",
    role: "owner"
  };
  const customerUser = {
    _id: new mongoose.Types.ObjectId("dddddddddddddddddddddddd"),
    name: "Catalog Customer",
    email: "customer@example.test",
    role: "customer"
  };
  User.findById = async function (id) {
    return [ownerUser, aliceUser, customerUser].find(function (user) { return user._id.toString() === id; }) || null;
  };
  const ownerToken = jwt.sign({}, process.env.JWT_SECRET, {
    subject: ownerUser._id.toString(),
    issuer: "restaurant-vibe-picker",
    audience: "restaurant-vibe-picker-api",
    expiresIn: "1h"
  });
  const customerToken = jwt.sign({}, process.env.JWT_SECRET, {
    subject: customerUser._id.toString(),
    issuer: "restaurant-vibe-picker",
    audience: "restaurant-vibe-picker-api",
    expiresIn: "1h"
  });
  const aliceToken = jwt.sign({}, process.env.JWT_SECRET, {
    subject: aliceUser._id.toString(),
    issuer: "restaurant-vibe-picker",
    audience: "restaurant-vibe-picker-api",
    expiresIn: "1h"
  });
  const server = await new Promise(function (resolve) {
    const listener = app.listen(0, "127.0.0.1", function () {
      resolve(listener);
    });
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  async function request(path, method, body, token) {
    const options = { method: method || "GET" };
    if (token === undefined && ["POST", "PUT", "PATCH", "DELETE"].includes(method)) token = ownerToken;
    if (body !== undefined) {
      options.headers = { "content-type": "application/json" };
      options.body = JSON.stringify(body);
    }
    if (token) options.headers = { ...options.headers, authorization: `Bearer ${token}` };
    const response = await fetch(`${baseUrl}${path}`, options);
    return { status: response.status, body: await response.json() };
  }

  try {
    await suite.test("preserves health and list/detail response contracts", async function () {
      const health = await request("/api/health");
      assert.equal(health.status, 200);
      assert.equal(health.body.data.status, "ok");

      const all = await request("/api/restaurants");
      assert.equal(all.status, 200);
      assert.equal(all.body.success, true);
      assert.equal(all.body.data.length, 3);
      assert.equal(typeof all.body.data[0].id, "string");
      assert.equal(Object.hasOwn(all.body.data[0], "_id"), false);

      const detail = await request("/api/restaurants/aaaaaaaaaaaaaaaaaaaaaaaa");
      assert.equal(detail.status, 200);
      assert.equal(detail.body.data.name, "Sample Garden Kitchen");
    });

    await suite.test("supports Mongo-backed query filters", async function () {
      const vibe = await request("/api/restaurants?vibe=CHILL");
      assert.deepEqual(vibe.body.data.map(function (item) { return item.name; }), ["Sample Garden Kitchen"]);

      const cuisine = await request("/api/restaurants?cuisine=chine");
      assert.deepEqual(cuisine.body.data.map(function (item) { return item.name; }).sort(), [
        "Golden Wok Noodle Lab",
        "Sample Ember Noodles"
      ]);

      const combined = await request("/api/restaurants?maxBudget=600&minRating=4.5&search=seasonal");
      assert.deepEqual(combined.body.data.map(function (item) { return item.name; }), ["Sample Garden Kitchen"]);

      const invalidFilter = await request("/api/restaurants?minRating=6");
      assert.equal(invalidFilter.status, 400);
      assert.equal(invalidFilter.body.error.code, "INVALID_FILTER");
    });

    await suite.test("owner list returns only explicitly linked restaurants", async function () {
      const ownerList = await request("/api/restaurants/mine", "GET", undefined, ownerToken);
      assert.equal(ownerList.status, 200);
      assert.deepEqual(ownerList.body.data.map(function (restaurant) { return restaurant.name; }), ["Sample Garden Kitchen"]);

      const aliceList = await request("/api/restaurants/mine", "GET", undefined, aliceToken);
      assert.equal(aliceList.status, 200);
      assert.deepEqual(aliceList.body.data.map(function (restaurant) { return restaurant.name; }), ["Golden Wok Noodle Lab"]);
      assert.equal(Object.hasOwn(aliceList.body.data[0], "ownerId"), false);
      assert.equal(aliceList.body.data[0].id, "6adf003d391d8fa6218b4661");

      const customerList = await request("/api/restaurants/mine", "GET", undefined, customerToken);
      assert.equal(customerList.status, 403);

      const unauthenticated = await request("/api/restaurants/mine");
      assert.equal(unauthenticated.status, 401);
      assert.equal(unauthenticated.body.error.code, "AUTHENTICATION_REQUIRED");
    });

    await suite.test("validates body data and protects Mongo document IDs", async function () {
      for (const idField of ["id", "_id"]) {
        const invalidId = await request("/api/restaurants", "POST", {
          [idField]: "cccccccccccccccccccccccc",
          name: "Client ID Cafe",
          cuisine: "Cafe",
          vibe: "chill",
          budget: 100,
          rating: 4
        });
        assert.equal(invalidId.status, 400);
      }

      const invalidBody = await request("/api/restaurants", "POST", {
        name: "",
        cuisine: "Cafe",
        vibe: "chill",
        budget: -20,
        rating: 6
      });
      assert.equal(invalidBody.status, 400);
      assert.equal(invalidBody.body.error.code, "VALIDATION_ERROR");
    });

    await suite.test("creates, reads, replaces, patches atomically, and deletes", async function () {
      const created = await request("/api/restaurants", "POST", {
        name: "CRUD Test Bistro",
        cuisine: "Test Fusion",
        vibe: "romantic",
        budget: 750,
        rating: 4.2,
        description: "Original description.",
        location: { lat: 12, lng: 34, address: "Initial Address" },
        tags: ["Test"],
        dishes: [{ name: "Test dish", price: 25 }],
        menu: [{ name: "Test dish", price: 25 }]
      });
      assert.equal(created.status, 201);
      assert.match(created.body.data.id, /^[a-f\d]{24}$/i);
      const id = created.body.data.id;

      const replaced = await request(`/api/restaurants/${id}`, "PUT", {
        name: "Replacement Bistro",
        cuisine: "Mediterranean",
        vibe: "chill",
        budget: 600,
        rating: 4.7
      });
      assert.equal(replaced.status, 200);
      assert.deepEqual(replaced.body.data.tags, []);
      assert.equal(replaced.body.data.location.address, "");

      const patched = await request(`/api/restaurants/${id}`, "PATCH", {
        name: "Patched Bistro",
        location: { address: "Updated Address" }
      });
      assert.equal(patched.status, 200);
      assert.equal(patched.body.data.location.lat, 0);
      assert.equal(patched.body.data.budget, 600);

      const failedPatch = await request(`/api/restaurants/${id}`, "PATCH", {
        name: "Must Not Be Applied",
        budget: -1
      });
      assert.equal(failedPatch.status, 400);
      const afterFailedPatch = await request(`/api/restaurants/${id}`);
      assert.equal(afterFailedPatch.body.data.name, "Patched Bistro");
      assert.equal(afterFailedPatch.body.data.budget, 600);

      const attemptedIdChange = await request(`/api/restaurants/${id}`, "PATCH", {
        _id: "dddddddddddddddddddddddd",
        name: "ID Change Attempt"
      });
      assert.equal(attemptedIdChange.status, 400);

      const deleted = await request(`/api/restaurants/${id}`, "DELETE");
      assert.equal(deleted.status, 200);
      assert.equal(deleted.body.data.id, id);
      const afterDelete = await request(`/api/restaurants/${id}`);
      assert.equal(afterDelete.status, 404);
    });

    await suite.test("rejects ownerId in request bodies as a claim of ownership", async function () {
      const createAttempt = await request("/api/restaurants", "POST", {
        name: "Claimed Cafe",
        cuisine: "Cafe",
        vibe: "chill",
        budget: 100,
        rating: 4,
        ownerId: aliceUser._id.toString()
      }, ownerToken);
      assert.equal(createAttempt.status, 400);
      assert.equal(createAttempt.body.error.code, "VALIDATION_ERROR");

      const patchAttempt = await request("/api/restaurants/6adf003d391d8fa6218b4661", "PATCH", {
        ownerId: ownerUser._id.toString(),
        description: "Should not be claimed"
      }, aliceToken);
      assert.equal(patchAttempt.status, 400);

      const afterAttempt = await request("/api/restaurants/6adf003d391d8fa6218b4661");
      assert.equal(afterAttempt.body.data.description, "Sizzling wok-tossed noodles.");
    });

    await suite.test("rejects customer writes and cross-owner restaurant changes", async function () {
      const customerWrite = await request("/api/restaurants/aaaaaaaaaaaaaaaaaaaaaaaa", "PATCH", {
        description: "Customer attempt"
      }, customerToken);
      assert.equal(customerWrite.status, 403);

      const otherOwnerWrite = await request("/api/restaurants/bbbbbbbbbbbbbbbbbbbbbbbb", "PATCH", {
        description: "Cross-owner attempt"
      }, ownerToken);
      assert.equal(otherOwnerWrite.status, 403);

      const goldenWokEdit = await request("/api/restaurants/6adf003d391d8fa6218b4661", "PATCH", {
        description: "Cross-owner Golden Wok attempt"
      }, ownerToken);
      assert.equal(goldenWokEdit.status, 403);
      const goldenWokDelete = await request("/api/restaurants/6adf003d391d8fa6218b4661", "DELETE", undefined, ownerToken);
      assert.equal(goldenWokDelete.status, 403);

      const afterAttempts = await request("/api/restaurants/bbbbbbbbbbbbbbbbbbbbbbbb");
      assert.equal(afterAttempts.body.data.description, "A casual noodle shop with wok-fired dishes and adjustable spice levels.");
      const goldenWokAfter = await request("/api/restaurants/6adf003d391d8fa6218b4661");
      assert.equal(goldenWokAfter.status, 200);
      assert.equal(goldenWokAfter.body.data.name, "Golden Wok Noodle Lab");

      const aliceEdit = await request("/api/restaurants/6adf003d391d8fa6218b4661", "PATCH", {
        description: "Updated by the linked owner"
      }, aliceToken);
      assert.equal(aliceEdit.status, 200);
      assert.equal(aliceEdit.body.data.description, "Updated by the linked owner");
      assert.equal(Object.hasOwn(aliceEdit.body.data, "ownerId"), false);
    });

    await suite.test("uploads a restaurant image for the owning restaurant only", async function () {
      const uploadDirectory = path.resolve(__dirname, "../public/uploads");
      await fs.mkdir(uploadDirectory, { recursive: true });
      const filesBefore = new Set(await fs.readdir(uploadDirectory));

      async function cleanupNewUploads() {
        const filesAfter = await fs.readdir(uploadDirectory);
        await Promise.all(filesAfter.filter(function (file) {
          return !filesBefore.has(file);
        }).map(function (file) {
          return fs.unlink(path.join(uploadDirectory, file));
        }));
      }

      async function uploadImage(restaurantId, fileOptions, token) {
        const form = new FormData();
        if (fileOptions) {
          form.append(
            fileOptions.fieldName || "image",
            new Blob([fileOptions.bytes], { type: fileOptions.type }),
            fileOptions.name
          );
        }
        const headers = {};
        if (token) headers.authorization = `Bearer ${token}`;
        const response = await fetch(`${baseUrl}/api/restaurants/${restaurantId}/image`, {
          method: "POST",
          headers: headers,
          body: form
        });
        let body = null;
        try {
          body = await response.json();
        } catch (error) {
          body = null;
        }
        return { status: response.status, body: body };
      }

      const jpegBytes = Buffer.from("fake-jpeg-bytes");

      try {
        const uploaded = await uploadImage("aaaaaaaaaaaaaaaaaaaaaaaa", {
          bytes: jpegBytes,
          type: "image/jpeg",
          name: "storefront.jpg"
        }, ownerToken);
        assert.equal(uploaded.status, 200);
        assert.equal(uploaded.body.success, true);
        assert.match(uploaded.body.data.image, /^\/uploads\/[0-9a-f-]+\.jpg$/i);
        assert.equal(uploaded.body.data.name, "Sample Garden Kitchen");
        assert.doesNotMatch(uploaded.body.data.image, /storefront/i);

        const imageResponse = await fetch(`${baseUrl}${uploaded.body.data.image}`);
        assert.equal(imageResponse.status, 200);
        const served = Buffer.from(await imageResponse.arrayBuffer());
        assert.deepEqual(served, jpegBytes);

        const listed = await request("/api/restaurants/aaaaaaaaaaaaaaaaaaaaaaaa");
        assert.equal(listed.body.data.image, uploaded.body.data.image);

        const missing = await uploadImage("aaaaaaaaaaaaaaaaaaaaaaaa", undefined, ownerToken);
        assert.equal(missing.status, 400);
        assert.equal(missing.body.error.code, "IMAGE_REQUIRED");

        const unsupported = await uploadImage("aaaaaaaaaaaaaaaaaaaaaaaa", {
          bytes: Buffer.from("not-an-image"),
          type: "text/plain",
          name: "notes.txt"
        }, ownerToken);
        assert.equal(unsupported.status, 400);
        assert.equal(unsupported.body.error.code, "UNSUPPORTED_FILE_TYPE");

        const oversized = await uploadImage("aaaaaaaaaaaaaaaaaaaaaaaa", {
          bytes: Buffer.alloc(5 * 1024 * 1024 + 1),
          type: "image/jpeg",
          name: "huge.jpg"
        }, ownerToken);
        assert.equal(oversized.status, 400);
        assert.equal(oversized.body.error.code, "FILE_TOO_LARGE");

        const unauthenticated = await uploadImage("aaaaaaaaaaaaaaaaaaaaaaaa", {
          bytes: jpegBytes,
          type: "image/jpeg",
          name: "photo.jpg"
        }, null);
        assert.equal(unauthenticated.status, 401);
        assert.equal(unauthenticated.body.error.code, "AUTHENTICATION_REQUIRED");

        const customerUpload = await uploadImage("aaaaaaaaaaaaaaaaaaaaaaaa", {
          bytes: jpegBytes,
          type: "image/jpeg",
          name: "photo.jpg"
        }, customerToken);
        assert.equal(customerUpload.status, 403);

        const crossOwner = await uploadImage("6adf003d391d8fa6218b4661", {
          bytes: jpegBytes,
          type: "image/jpeg",
          name: "photo.jpg"
        }, ownerToken);
        assert.equal(crossOwner.status, 403);
        const goldenWok = await request("/api/restaurants/6adf003d391d8fa6218b4661");
        assert.equal(goldenWok.body.data.image, "");

        const invalidId = await uploadImage("not-an-object-id", {
          bytes: jpegBytes,
          type: "image/jpeg",
          name: "photo.jpg"
        }, ownerToken);
        assert.equal(invalidId.status, 400);
        assert.equal(invalidId.body.error.code, "INVALID_RESTAURANT_ID");

        const missingRestaurant = await uploadImage("eeeeeeeeeeeeeeeeeeeeeeee", {
          bytes: jpegBytes,
          type: "image/jpeg",
          name: "photo.jpg"
        }, ownerToken);
        assert.equal(missingRestaurant.status, 404);
        assert.equal(missingRestaurant.body.error.code, "RESTAURANT_NOT_FOUND");
      } finally {
        await cleanupNewUploads();
      }
    });

    await suite.test("returns 400 for invalid IDs and 404 for missing records", async function () {
      const invalidId = await request("/api/restaurants/not-an-object-id");
      assert.equal(invalidId.status, 400);
      assert.equal(invalidId.body.error.code, "INVALID_RESTAURANT_ID");

      for (const method of ["GET", "PUT", "PATCH", "DELETE"]) {
        const missing = await request("/api/restaurants/eeeeeeeeeeeeeeeeeeeeeeee", method, method === "GET" || method === "DELETE" ? undefined : {}, ownerToken);
        assert.equal(missing.status, 404);
        assert.equal(missing.body.error.code, "RESTAURANT_NOT_FOUND");
      }
    });
  } finally {
    await new Promise(function (resolve, reject) {
      server.close(function (error) {
        if (error) return reject(error);
        return resolve();
      });
      server.closeAllConnections();
    });
    restoreModel();
    User.findById = originalFindUser;
    if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalJwtSecret;
  }
});