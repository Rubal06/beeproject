const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const app = require("./app");
const { connectToDatabase, sanitizeConnectionError, describeMongoConnection } = require("./config/database");
const { getJwtSecret } = require("./config/jwt");
const { repairMisnamedOwnerIdFields, describeOwnerIdFieldRepair } = require("./lib/ownerIdFieldRepair");

async function startServer() {
  try {
    getJwtSecret();
  } catch (error) {
    console.error("JWT_SECRET must be configured with a non-placeholder value of at least 32 characters before starting the API.");
    process.exitCode = 1;
    return null;
  }

  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is not configured. Set it in the environment or backend/.env.");
    process.exitCode = 1;
    return null;
  }

  try {
    const connection = await connectToDatabase();
    console.log(describeMongoConnection(process.env.MONGODB_URI));
    const repair = await repairMisnamedOwnerIdFields(connection);
    const repairMessage = describeOwnerIdFieldRepair(repair);
    if (repairMessage) console.log(repairMessage);
  } catch (error) {
    console.error("Could not connect to MongoDB. Check MONGODB_URI, network access, and database availability.");
    const errorName = error && typeof error.name === "string" ? error.name : "Error";
    console.error(`MongoDB connection diagnostic (${errorName}): ${sanitizeConnectionError(error)}`);
    process.exitCode = 1;
    return null;
  }

  const port = Number(process.env.PORT) || 3001;
  const server = app.listen(port, function () {
    console.log(`Restaurant Vibe Picker API listening on port ${port}`);
  });
  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = startServer;