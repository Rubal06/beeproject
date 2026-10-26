const path = require("node:path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Restaurant = require("../models/Restaurant");
const legacyRestaurants = require("../data/legacyRestaurants");
const { getDatabaseTargetInfo, importLegacyRestaurants } = require("../lib/legacyRestaurantImport");

function parseArguments(args) {
  const result = { apply: false, expectedDatabase: null, help: false, inspectTarget: false };
  for (let index = 0; index < args.length; index++) {
    if (args[index] === "--apply") result.apply = true;
    else if (args[index] === "--dry-run") result.apply = false;
    else if (args[index] === "--inspect-target") result.inspectTarget = true;
    else if (args[index] === "--expected-database" && args[index + 1]) result.expectedDatabase = args[++index];
    else if (args[index] === "--help") result.help = true;
    else throw new Error(`Unknown argument: ${args[index]}`);
  }
  return result;
}

async function main(args) {
  const options = parseArguments(args);
  if (options.help) {
    console.log("Usage: npm run import:legacy -- --expected-database <database-name> [--apply]");
    console.log("Default mode is dry-run. --apply performs insert-only migration after database-name verification.");
    console.log("Use --inspect-target to print only local/remote classification and database name; credentials and host are not shown.");
    return;
  }

  dotenv.config({ path: path.resolve(__dirname, "../../.env") });
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not configured");
  const target = getDatabaseTargetInfo(uri);
  if (options.inspectTarget) {
    console.log(`Configured MongoDB target: ${target.targetType}; database '${target.databaseName}'.`);
    return;
  }
  if (!options.expectedDatabase) throw new Error("Pass --expected-database to confirm the intended database");

  const actualDatabase = target.databaseName;
  if (actualDatabase !== options.expectedDatabase) {
    throw new Error(`Database check failed: expected '${options.expectedDatabase}', configured target is '${actualDatabase}'. No import was performed.`);
  }

  await mongoose.connect(uri);
  try {
    const counts = await importLegacyRestaurants({
      Restaurant: Restaurant,
      records: legacyRestaurants,
      apply: options.apply
    });
    const operation = options.apply ? "Import complete" : "Dry run complete";
    console.log(`${operation} for database '${actualDatabase}'.`);
    console.log(`${options.apply ? "Inserted" : "Would insert"}: ${counts.inserted}`);
    console.log(`Already present/matched: ${counts.matched}`);
    console.log(`Skipped invalid source records: ${counts.skipped}`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).catch(function (error) {
    console.error(`Legacy restaurant import stopped: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { main, parseArguments };
