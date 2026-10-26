const mongoose = require("mongoose");
const { getDatabaseNameFromUri, getDatabaseTargetInfo } = require("../config/database");

function buildLegacyRestaurant(source) {
  if (!source || !Number.isSafeInteger(source.id) || source.id < 1) {
    throw new Error("Legacy restaurant must have a positive integer id");
  }
  if (typeof source.name !== "string" || !source.name.trim() || typeof source.cuisine !== "string" || !source.cuisine.trim()) {
    throw new Error("Legacy restaurant must have a name and cuisine");
  }

  const record = { ...source };
  const sourceMongoId = record.mongoId || record._id || null;
  delete record.id;
  delete record.mongoId;
  delete record.ownerId;
  record.legacyId = source.id;
  record.legacyKey = `restaurant-v1:${source.id}`;

  if (sourceMongoId && mongoose.Types.ObjectId.isValid(sourceMongoId)) {
    record._id = new mongoose.Types.ObjectId(String(sourceMongoId));
  } else {
    delete record._id;
  }

  return record;
}

async function findExistingRestaurant(Restaurant, source, legacyKey) {
  const byLegacyKey = await Restaurant.findOne({ legacyKey: legacyKey });
  if (byLegacyKey) return byLegacyKey;

  const byLegacyId = await Restaurant.findOne({ legacyId: source.id });
  if (byLegacyId) return byLegacyId;

  return Restaurant.findOne({
    name: source.name.trim(),
    cuisine: source.cuisine.trim()
  });
}

async function importLegacyRestaurants(options) {
  const Restaurant = options.Restaurant;
  const records = options.records;
  const apply = options.apply === true;
  const counts = { inserted: 0, matched: 0, skipped: 0 };

  for (const source of records) {
    let record;
    try {
      record = buildLegacyRestaurant(source);
      const document = new Restaurant(record);
      await document.validate();
    } catch (error) {
      counts.skipped++;
      continue;
    }

    const existing = await findExistingRestaurant(Restaurant, source, record.legacyKey);
    if (existing) {
      counts.matched++;
      continue;
    }

    if (!apply) {
      counts.inserted++;
      continue;
    }

    try {
      await Restaurant.create(record);
      counts.inserted++;
    } catch (error) {
      if (error && error.code === 11000) {
        counts.matched++;
        continue;
      }
      throw error;
    }
  }

  return counts;
}

module.exports = { buildLegacyRestaurant, importLegacyRestaurants, getDatabaseNameFromUri, getDatabaseTargetInfo };
