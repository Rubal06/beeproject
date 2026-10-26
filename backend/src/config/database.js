const mongoose = require("mongoose");

async function connectToDatabase(uri = process.env.MONGODB_URI) {
  if (!uri || !uri.trim()) {
    throw new Error("MONGODB_URI is not configured");
  }

  await mongoose.connect(uri);
  return mongoose.connection;
}

async function disconnectFromDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function getDatabaseNameFromUri(uri) {
  let parsed;
  try {
    parsed = new URL(uri);
  } catch (error) {
    throw new Error("MONGODB_URI is invalid");
  }
  const pathDatabaseName = decodeURIComponent(parsed.pathname.replace(/^\/+/, "").split("/")[0] || "");
  return pathDatabaseName || parsed.searchParams.get("dbName") || "test";
}

function getDatabaseTargetInfo(uri) {
  const databaseName = getDatabaseNameFromUri(uri);
  const parsed = new URL(uri);
  const isLocal = ["localhost", "127.0.0.1", "::1"].includes(parsed.hostname);
  return { databaseName: databaseName, targetType: isLocal ? "local" : "remote" };
}

function describeMongoConnection(uri) {
  const target = getDatabaseTargetInfo(uri);
  return `Connected to ${target.targetType} MongoDB database '${target.databaseName}'.`;
}

function sanitizeConnectionError(error, uri = process.env.MONGODB_URI) {
  let message = error && typeof error.message === "string"
    ? error.message
    : "Unknown MongoDB connection error";
  const credentials = [];

  try {
    const parsedUri = new URL(uri);
    credentials.push(parsedUri.username, parsedUri.password);
    credentials.push(decodeURIComponent(parsedUri.username), decodeURIComponent(parsedUri.password));
  } catch {}

  message = message.replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[REDACTED_MONGODB_URI]");
  credentials.filter(Boolean).forEach(function (credential) {
    message = message.split(credential).join("[REDACTED]");
  });
  message = message.replace(/((?:username|user|password|passwd|pwd)\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s,;]+)/gi, "$1[REDACTED]");

  return message || "MongoDB connection failed";
}

module.exports = {
  connectToDatabase,
  disconnectFromDatabase,
  sanitizeConnectionError,
  getDatabaseNameFromUri,
  getDatabaseTargetInfo,
  describeMongoConnection
};