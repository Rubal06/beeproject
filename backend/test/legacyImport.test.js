const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { test } = require("node:test");
const legacyRestaurants = require("../src/data/legacyRestaurants");
const Restaurant = require("../src/models/Restaurant");
const { buildLegacyRestaurant, getDatabaseTargetInfo, importLegacyRestaurants } = require("../src/lib/legacyRestaurantImport");
const { parseArguments } = require("../src/scripts/importLegacyRestaurants");

const expectedOriginalNames = [
  "Taco Loco Fiesta",
  "Matcha & Chill Cafe",
  "Burger Royale & Brews",
  "Trattoria Bella Notte",
  "Golden Wok Noodle Lab",
  "The Velvet Steakhouse",
  "Curry Blossom Express",
  "Oceanic Sushi & Raw Bar",
  "Slice Oasis Pizza",
  "Sunnyside Breakfast Club"
];

function makeMemoryRestaurantModel() {
  const records = [];
  class MemoryRestaurant {
    constructor(record) {
      Object.assign(this, record);
    }

    async validate() {
      assert.ok(this.name);
      assert.ok(this.cuisine);
      assert.ok(Number.isFinite(this.budget));
      assert.ok(Number.isFinite(this.rating));
    }

    static async findOne(query) {
      if (query.legacyKey) return records.find(function (record) { return record.legacyKey === query.legacyKey; }) || null;
      if (query.legacyId) return records.find(function (record) { return record.legacyId === query.legacyId; }) || null;
      return records.find(function (record) {
        return record.name === query.name && record.cuisine === query.cuisine;
      }) || null;
    }

    static async create(record) {
      records.push(record);
      return record;
    }
  }
  return { Model: MemoryRestaurant, records: records };
}

test("recovers the complete original restaurant collection and preserves meaningful fields", function () {
  assert.equal(legacyRestaurants.length, 10);
  assert.deepEqual(legacyRestaurants.map(function (restaurant) { return restaurant.name; }), expectedOriginalNames);

  const taco = buildLegacyRestaurant(legacyRestaurants[0]);
  assert.equal(taco.legacyId, 1);
  assert.equal(taco.legacyKey, "restaurant-v1:1");
  assert.equal(Object.hasOwn(taco, "_id"), false);
  assert.equal(Object.hasOwn(taco, "ownerId"), false);
  assert.equal(taco.ownerEmail, "marco@tacofiesta.com");
  assert.equal(taco.location.address, "124 Sunset Boulevard, Downtown");
  assert.equal(taco.dishes.length, 5);
  assert.equal(taco.menu.length, 5);
  assert.equal(taco.reviews.length, 3);
  assert.equal(taco.image, legacyRestaurants[0].image);

  const sourceWithMongoId = buildLegacyRestaurant({ ...legacyRestaurants[0], mongoId: "64b7f0a0e3c2a9d6f1b2c3d4" });
  assert.ok(sourceWithMongoId._id instanceof mongoose.Types.ObjectId);
  assert.equal(sourceWithMongoId._id.toString(), "64b7f0a0e3c2a9d6f1b2c3d4");
});

test("legacy import is dry-run by default, insert-only, and idempotent", async function () {
  const memory = makeMemoryRestaurantModel();

  const dryRun = await importLegacyRestaurants({ Model: memory.Model, Restaurant: memory.Model, records: legacyRestaurants });
  assert.deepEqual(dryRun, { inserted: 10, matched: 0, skipped: 0 });
  assert.equal(memory.records.length, 0);

  const applied = await importLegacyRestaurants({ Restaurant: memory.Model, records: legacyRestaurants, apply: true });
  assert.deepEqual(applied, { inserted: 10, matched: 0, skipped: 0 });
  assert.equal(memory.records.length, 10);
  assert.equal(memory.records.every(function (record) { return !record.ownerId; }), true);

  const rerun = await importLegacyRestaurants({ Restaurant: memory.Model, records: legacyRestaurants, apply: true });
  assert.deepEqual(rerun, { inserted: 0, matched: 10, skipped: 0 });
  assert.equal(memory.records.length, 10);
});

test("database inspection reports only local/remote category and database name", function () {
  assert.deepEqual(getDatabaseTargetInfo("mongodb://user:password@127.0.0.1:27017/restaurant_vibe_picker"), {
    databaseName: "restaurant_vibe_picker",
    targetType: "local"
  });
  assert.deepEqual(getDatabaseTargetInfo("mongodb+srv://user:password@cluster.example.test/restaurant_vibe_picker"), {
    databaseName: "restaurant_vibe_picker",
    targetType: "remote"
  });
  assert.equal(getDatabaseTargetInfo("mongodb+srv://user:password@cluster.example.test/?retryWrites=true").databaseName, "test");
  assert.deepEqual(parseArguments([]), { apply: false, expectedDatabase: null, help: false, inspectTarget: false });
  assert.equal(parseArguments(["--apply", "--expected-database", "restaurant_vibe_picker"]).apply, true);
});
