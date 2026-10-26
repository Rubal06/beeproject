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
  sanitizeConnectionError
};