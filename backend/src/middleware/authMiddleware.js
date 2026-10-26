const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { getJwtSecret } = require("../config/jwt");

function sendAuthError(response, status, code, message) {
  return response.status(status).json({
    success: false,
    error: { code: code, message: message }
  });
}

async function authenticateToken(request, response, next) {
  const authorization = request.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(authorization);
  if (!match) {
    return sendAuthError(response, 401, "AUTHENTICATION_REQUIRED", "A valid bearer token is required");
  }

  let payload;
  try {
    payload = jwt.verify(match[1], getJwtSecret(), {
      issuer: "restaurant-vibe-picker",
      audience: "restaurant-vibe-picker-api",
      algorithms: ["HS256"]
    });
  } catch (error) {
    return sendAuthError(response, 401, "INVALID_TOKEN", "The authentication token is invalid or expired");
  }

  if (!payload || typeof payload.sub !== "string") {
    return sendAuthError(response, 401, "INVALID_TOKEN", "The authentication token is invalid or expired");
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) return sendAuthError(response, 401, "INVALID_TOKEN", "The authentication token is invalid or expired");
    request.authUser = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

function authorizeRoles(...allowedRoles) {
  return function (request, response, next) {
    if (!request.authUser) {
      return sendAuthError(response, 401, "AUTHENTICATION_REQUIRED", "Authentication is required");
    }
    if (!allowedRoles.includes(request.authUser.role)) {
      return sendAuthError(response, 403, "FORBIDDEN", "You are not authorized to perform this action");
    }
    return next();
  };
}

module.exports = { authenticateToken, authorizeRoles };
