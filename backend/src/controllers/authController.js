const crypto = require("node:crypto");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { getJwtSecret } = require("../config/jwt");

const passwordRounds = 12;
const allowedRegistrationFields = new Set(["name", "email", "password", "role", "ownerRegistrationCode"]);

function sendError(response, status, code, message, details) {
  const error = { code: code, message: message };
  if (details) error.details = details;
  return response.status(status).json({ success: false, error: error });
}

function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function isValidEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function publicUser(user) {
  const result = typeof user.toJSON === "function" ? user.toJSON() : { ...user };
  delete result.passwordHash;
  delete result.password;
  delete result.__v;
  if (result._id !== undefined) {
    result.id = result._id.toString();
    delete result._id;
  }
  return result;
}

function issueToken(user) {
  const userId = user._id ? user._id.toString() : user.id;
  return jwt.sign({}, getJwtSecret(), {
    subject: userId,
    issuer: "restaurant-vibe-picker",
    audience: "restaurant-vibe-picker-api",
    expiresIn: "1h",
    algorithm: "HS256"
  });
}

function validOwnerRegistrationCode(providedCode) {
  const expectedCode = process.env.OWNER_REGISTRATION_CODE;
  if (typeof expectedCode !== "string" || expectedCode.length < 16 || /^replace-with-/i.test(expectedCode) || typeof providedCode !== "string") return false;
  const provided = Buffer.from(providedCode, "utf8");
  const expected = Buffer.from(expectedCode, "utf8");
  return provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
}

function validateAllowedFields(body, allowedFields) {
  const errors = [];
  Object.keys(body).forEach(function (field) {
    if (!allowedFields.has(field)) errors.push({ field: field, message: "Is not an allowed field." });
  });
  return errors;
}

async function register(request, response, next) {
  const body = request.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return sendError(response, 400, "VALIDATION_ERROR", "Request body must be a JSON object");
  }

  const errors = validateAllowedFields(body, allowedRegistrationFields);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const role = body.role === undefined ? "customer" : body.role;

  if (name.length < 2 || name.length > 80) errors.push({ field: "name", message: "Must contain between 2 and 80 characters." });
  if (!isValidEmail(email)) errors.push({ field: "email", message: "Must be a valid email address." });
  if (Buffer.byteLength(password, "utf8") < 12 || Buffer.byteLength(password, "utf8") > 72) {
    errors.push({ field: "password", message: "Must contain at least 12 characters and no more than 72 UTF-8 bytes." });
  }
  if (role !== "customer" && role !== "owner") errors.push({ field: "role", message: "Must be customer or owner." });
  if (role === "customer" && body.ownerRegistrationCode !== undefined) {
    errors.push({ field: "ownerRegistrationCode", message: "Is only accepted for owner registration." });
  }
  if (errors.length > 0) return sendError(response, 400, "VALIDATION_ERROR", "Invalid registration data", errors);
  if (role === "owner" && !validOwnerRegistrationCode(body.ownerRegistrationCode)) {
    return sendError(response, 403, "OWNER_REGISTRATION_NOT_ALLOWED", "A valid owner invitation code is required");
  }

  try {
    const existingUser = await User.findOne({ email: email }).select("_id");
    if (existingUser) return sendError(response, 409, "EMAIL_ALREADY_REGISTERED", "An account with this email already exists");

    const passwordHash = await bcrypt.hash(password, passwordRounds);
    const user = await User.create({ name: name, email: email, passwordHash: passwordHash, role: role });
    return response.status(201).json({
      success: true,
      data: { user: publicUser(user), token: issueToken(user) }
    });
  } catch (error) {
    if (error && error.code === 11000) {
      return sendError(response, 409, "EMAIL_ALREADY_REGISTERED", "An account with this email already exists");
    }
    return next(error);
  }
}

async function login(request, response, next) {
  const body = request.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return sendError(response, 400, "VALIDATION_ERROR", "Request body must be a JSON object");
  }

  const errors = validateAllowedFields(body, new Set(["email", "password"]));
  const email = normalizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  if (!isValidEmail(email)) errors.push({ field: "email", message: "Must be a valid email address." });
  if (password.length === 0) errors.push({ field: "password", message: "Is required." });
  if (errors.length > 0) return sendError(response, 400, "VALIDATION_ERROR", "Invalid login data", errors);

  try {
    const user = await User.findOne({ email: email }).select("+passwordHash");
    const passwordMatches = user && await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) return sendError(response, 401, "INVALID_CREDENTIALS", "Email or password is incorrect");

    return response.status(200).json({
      success: true,
      data: { user: publicUser(user), token: issueToken(user) }
    });
  } catch (error) {
    return next(error);
  }
}

function getCurrentUser(request, response) {
  return response.status(200).json({
    success: true,
    data: { user: publicUser(request.authUser) }
  });
}

module.exports = { register, login, getCurrentUser };
