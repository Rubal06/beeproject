const path = require("node:path");
const express = require("express");
const cors = require("cors");
const restaurantRoutes = require("./routes/restaurantRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();
app.use("/uploads", express.static(path.resolve(__dirname, "../public/uploads")));

const allowedOrigins = new Set([
  "http://localhost:5500",
  "http://127.0.0.1:5500",
  ...(process.env.FRONTEND_ORIGIN || "").split(",").map(function (origin) { return origin.trim(); }).filter(Boolean)
]);
app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  allowedHeaders: ["Content-Type", "Authorization"],
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
}));
app.use(express.json());

app.get("/api/health", function (request, response) {
  response.status(200).json({
    success: true,
    data: { status: "ok" }
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api", restaurantRoutes);

app.use(function (request, response) {
  response.status(404).json({
    success: false,
    error: {
      code: "ROUTE_NOT_FOUND",
      message: "Route not found"
    }
  });
});

app.use(function (error, request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  const isMalformedJson = error instanceof SyntaxError && error.status === 400 && Object.prototype.hasOwnProperty.call(error, "body");
  const isValidationError = error && (error.name === "ValidationError" || error.name === "CastError");
  const isDuplicateKey = error && error.code === 11000;

  const status = isDuplicateKey ? 409 : isMalformedJson || isValidationError ? 400 : 500;
  const code = isDuplicateKey
    ? "DUPLICATE_RESOURCE"
    : isMalformedJson
      ? "INVALID_JSON"
      : isValidationError
        ? "VALIDATION_ERROR"
        : "INTERNAL_SERVER_ERROR";
  const message = isMalformedJson
    ? "Request body must contain valid JSON"
    : isDuplicateKey
      ? "A record with these details already exists"
      : isValidationError
      ? "Invalid restaurant data"
      : "An unexpected error occurred";

  return response.status(status).json({
    success: false,
    error: {
      code: code,
      message: message
    }
  });
});

module.exports = app;