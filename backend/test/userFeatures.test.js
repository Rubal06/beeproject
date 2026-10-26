const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { test } = require("node:test");
const app = require("../src/app");
const Restaurant = require("../src/models/Restaurant");
const User = require("../src/models/User");

const testSecret = "user-feature-test-secret-at-least-32-bytes";
const customerId = new mongoose.Types.ObjectId("111111111111111111111111");
const ownerId = new mongoose.Types.ObjectId("222222222222222222222222");
const restaurantId = new mongoose.Types.ObjectId("aaaaaaaaaaaaaaaaaaaaaaaa");

function makeToken(id) {
  return jwt.sign({}, testSecret, {
    subject: id.toString(),
    issuer: "restaurant-vibe-picker",
    audience: "restaurant-vibe-picker-api",
    expiresIn: "1h"
  });
}

test("favorites and customer review APIs persist per-user changes and enforce roles", async function (suite) {
  const previousSecret = process.env.JWT_SECRET;
  const originalUserFindById = User.findById;
  const originalRestaurantFindById = Restaurant.findById;
  const originalRestaurantExists = Restaurant.exists;
  process.env.JWT_SECRET = testSecret;

  const customer = { _id: customerId, name: "Review Customer", email: "customer@example.test", role: "customer" };
  const owner = { _id: ownerId, name: "Restaurant Owner", email: "owner@example.test", role: "owner" };
  const records = new Map();
  const restaurant = new Restaurant({
    _id: restaurantId,
    name: "Test Noodle House",
    cuisine: "Japanese",
    vibe: "chill",
    budget: 500,
    rating: 4,
    reviews: [{ user: "Legacy Reviewer", rating: 4, comment: "A seeded review." }]
  });
  restaurant.save = async function () {
    records.set(this._id.toString(), this);
    return this;
  };
  records.set(restaurantId.toString(), restaurant);

  const favoriteIdsByUser = new Map();
  User.findById = async function (id) {
    const user = [customer, owner].find(function (candidate) { return candidate._id.toString() === id.toString(); });
    if (!user) return null;
    const favorites = [...(favoriteIdsByUser.get(user._id.toString()) || [])];
    favorites.addToSet = function (favoriteId) {
      const normalized = favoriteId.toString();
      if (!favorites.some(function (item) { return item.toString() === normalized; })) favorites.push(favoriteId);
    };
    favorites.pull = function (favoriteId) {
      const normalized = favoriteId.toString();
      for (let index = favorites.length - 1; index >= 0; index--) {
        if (favorites[index].toString() === normalized) favorites.splice(index, 1);
      }
    };
    const userDocument = {
      ...user,
      favorites: favorites,
      save: async function () {
        favoriteIdsByUser.set(user._id.toString(), [...favorites]);
        return this;
      },
      populate: async function () {
        this.favorites = favorites.map(function (favoriteId) {
          const matched = records.get(favoriteId.toString());
          return matched || null;
        }).filter(Boolean);
        return this;
      }
    };
    return userDocument;
  };
  Restaurant.findById = async function (id) { return records.get(id.toString()) || null; };
  Restaurant.exists = async function (filter) { return records.has(filter._id.toString()) ? { _id: filter._id } : null; };

  const server = await new Promise(function (resolve) {
    const listener = app.listen(0, "127.0.0.1", function () { resolve(listener); });
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const customerToken = makeToken(customerId);
  const ownerToken = makeToken(ownerId);

  async function request(path, method, body, token) {
    const options = { method: method || "GET" };
    if (body !== undefined) {
      options.headers = { "content-type": "application/json" };
      options.body = JSON.stringify(body);
    }
    if (token) options.headers = { ...options.headers, authorization: `Bearer ${token}` };
    const response = await fetch(`${baseUrl}${path}`, options);
    return { status: response.status, body: await response.json() };
  }

  try {
    await suite.test("favorites require authentication and persist add/remove", async function () {
      assert.equal((await request("/api/users/me/favorites")).status, 401);

      const added = await request(`/api/users/me/favorites/${restaurantId}`, "POST", undefined, customerToken);
      assert.equal(added.status, 200);
      assert.equal(added.body.data.length, 1);
      assert.equal(added.body.data[0].id, restaurantId.toString());

      const listed = await request("/api/users/me/favorites", "GET", undefined, customerToken);
      assert.equal(listed.status, 200);
      assert.equal(listed.body.data[0].id, restaurantId.toString());

      const removed = await request(`/api/users/me/favorites/${restaurantId}`, "DELETE", undefined, customerToken);
      assert.equal(removed.status, 200);
      assert.deepEqual(removed.body.data, []);
    });

    await suite.test("customers can create or replace only their own rating", async function () {
      const noToken = await request(`/api/restaurants/${restaurantId}/reviews/me`, "PUT", { rating: 5 });
      assert.equal(noToken.status, 401);

      const invalid = await request(`/api/restaurants/${restaurantId}/reviews/me`, "PUT", { rating: 6 }, customerToken);
      assert.equal(invalid.status, 400);

      const first = await request(`/api/restaurants/${restaurantId}/reviews/me`, "PUT", { rating: 5, comment: "Loved it." }, customerToken);
      assert.equal(first.status, 200);
      assert.equal(first.body.data.reviews.length, 2);
      assert.equal(first.body.data.rating, 4.5);
      assert.equal(first.body.data.reviews[1].user, customer.name);

      const mine = await request(`/api/restaurants/${restaurantId}/reviews/me`, "GET", undefined, customerToken);
      assert.equal(mine.status, 200);
      assert.equal(mine.body.data.rating, 5);

      const replaced = await request(`/api/restaurants/${restaurantId}/reviews/me`, "PUT", { rating: 3 }, customerToken);
      assert.equal(replaced.status, 200);
      assert.equal(replaced.body.data.reviews.length, 2);
      assert.equal(replaced.body.data.rating, 3.5);

      const ownerDenied = await request(`/api/restaurants/${restaurantId}/reviews/me`, "PUT", { rating: 5 }, ownerToken);
      assert.equal(ownerDenied.status, 403);
    });
  } finally {
    await new Promise(function (resolve, reject) {
      server.close(function (error) {
        if (error) return reject(error);
        return resolve();
      });
      server.closeAllConnections();
    });
    User.findById = originalUserFindById;
    Restaurant.findById = originalRestaurantFindById;
    Restaurant.exists = originalRestaurantExists;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});
