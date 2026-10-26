const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const express = require("express");
const { test } = require("node:test");
const app = require("../src/app");
const User = require("../src/models/User");
const { authenticateToken, authorizeRoles } = require("../src/middleware/authMiddleware");
const { getJwtSecret } = require("../src/config/jwt");

test("authentication API hashes credentials and enforces authorization", async function (suite) {
  const originalEnvironment = {
    JWT_SECRET: process.env.JWT_SECRET,
    OWNER_REGISTRATION_CODE: process.env.OWNER_REGISTRATION_CODE
  };
  const originalMethods = {
    findOne: User.findOne,
    findById: User.findById,
    create: User.create
  };
  const secret = "auth-test-secret-with-at-least-32-bytes";
  const ownerCode = "auth-test-owner-invitation-code";
  const users = [];

  process.env.JWT_SECRET = secret;
  process.env.OWNER_REGISTRATION_CODE = ownerCode;

  User.findOne = function (filter) {
    return {
      select: async function () {
        return users.find(function (user) { return user.email === filter.email; }) || null;
      }
    };
  };
  User.findById = async function (id) {
    return users.find(function (user) { return user._id.toString() === id; }) || null;
  };
  User.create = async function (fields) {
    const user = new User(fields);
    await user.validate();
    users.push(user);
    return user;
  };

  const server = await new Promise(function (resolve) {
    const listener = app.listen(0, "127.0.0.1", function () { resolve(listener); });
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  async function request(path, method, body, token) {
    const options = { method: method || "GET" };
    if (body !== undefined) {
      options.headers = { "content-type": "application/json" };
      options.body = JSON.stringify(body);
    }
    if (token) {
      options.headers = { ...options.headers, authorization: `Bearer ${token}` };
    }
    const response = await fetch(`${baseUrl}${path}`, options);
    return { status: response.status, body: await response.json() };
  }

  try {
    await suite.test("requires a strong JWT secret", function () {
      process.env.JWT_SECRET = "short";
      assert.throws(getJwtSecret, /at least 32 characters/);
      process.env.JWT_SECRET = "replace-with-a-random-secret-at-least-32-characters-long";
      assert.throws(getJwtSecret, /non-placeholder/);
      process.env.JWT_SECRET = secret;
    });

    await suite.test("registers customers with a hash and never returns it", async function () {
      const result = await request("/api/auth/register", "POST", {
        name: "Avery Customer",
        email: " Avery@Example.Test ",
        password: "a-long-unique-passphrase"
      });

      assert.equal(result.status, 201);
      assert.equal(result.body.success, true);
      assert.equal(result.body.data.user.email, "avery@example.test");
      assert.equal(result.body.data.user.role, "customer");
      assert.equal(Object.hasOwn(result.body.data.user, "passwordHash"), false);
      assert.equal(Object.hasOwn(result.body.data.user, "password"), false);
      assert.equal(JSON.stringify(result.body).includes("a-long-unique-passphrase"), false);
      assert.equal(await bcrypt.compare("a-long-unique-passphrase", users[0].passwordHash), true);
      assert.notEqual(users[0].passwordHash, "a-long-unique-passphrase");
      assert.ok(result.body.data.token);
    });

    await suite.test("rejects duplicate registrations, invalid fields, and privileged roles", async function () {
      const duplicate = await request("/api/auth/register", "POST", {
        name: "Avery Again",
        email: "avery@example.test",
        password: "another-long-passphrase"
      });
      assert.equal(duplicate.status, 409);
      assert.equal(duplicate.body.error.code, "EMAIL_ALREADY_REGISTERED");

      const invalid = await request("/api/auth/register", "POST", {
        name: "A",
        email: "not-an-email",
        password: "tiny"
      });
      assert.equal(invalid.status, 400);

      const admin = await request("/api/auth/register", "POST", {
        name: "Attempted Admin",
        email: "admin@example.test",
        password: "a-long-unique-passphrase",
        role: "admin"
      });
      assert.equal(admin.status, 400);

      const ownerWithoutCode = await request("/api/auth/register", "POST", {
        name: "Owner Applicant",
        email: "restaurant-owner@example.test",
        password: "a-long-unique-passphrase",
        role: "owner"
      });
      assert.equal(ownerWithoutCode.status, 201);

      process.env.OWNER_REGISTRATION_CODE = "replace-with-a-separate-owner-invitation-code";
      const placeholderOwnerCode = await request("/api/auth/register", "POST", {
        name: "Placeholder Owner",
        email: "placeholder-owner@example.test",
        password: "a-long-unique-passphrase",
        role: "owner",
        ownerRegistrationCode: "replace-with-a-separate-owner-invitation-code"
      });
      assert.equal(placeholderOwnerCode.status, 201);
      process.env.OWNER_REGISTRATION_CODE = ownerCode;
    });

    await suite.test("logs in, rejects bad credentials, and returns the current user", async function () {
      const wrongPassword = await request("/api/auth/login", "POST", {
        email: "avery@example.test",
        password: "incorrect-long-passphrase"
      });
      assert.equal(wrongPassword.status, 401);
      assert.equal(wrongPassword.body.error.code, "INVALID_CREDENTIALS");

      const login = await request("/api/auth/login", "POST", {
        email: "AVERY@example.test",
        password: "a-long-unique-passphrase"
      });
      assert.equal(login.status, 200);
      assert.equal(Object.hasOwn(login.body.data.user, "passwordHash"), false);

      const current = await request("/api/auth/me", "GET", undefined, login.body.data.token);
      assert.equal(current.status, 200);
      assert.equal(current.body.data.user.email, "avery@example.test");
      assert.equal(Object.hasOwn(current.body.data.user, "passwordHash"), false);

      const missing = await request("/api/auth/me");
      assert.equal(missing.status, 401);
      const invalid = await request("/api/auth/me", "GET", undefined, "not.a.valid.token");
      assert.equal(invalid.status, 401);
    });

    await suite.test("requires owner role on a protected owner-only operation", async function () {
      const ownerResult = await request("/api/auth/register", "POST", {
        name: "Restaurant Owner",
        email: "owner@example.test",
        password: "another-long-passphrase",
        role: "owner",
        ownerRegistrationCode: ownerCode
      });
      assert.equal(ownerResult.status, 201);

      const protectedApp = express();
      protectedApp.get("/owner-only", authenticateToken, authorizeRoles("owner"), function (request, response) {
        response.status(200).json({ success: true, data: { role: request.authUser.role } });
      });
      const protectedServer = await new Promise(function (resolve) {
        const listener = protectedApp.listen(0, "127.0.0.1", function () { resolve(listener); });
      });
      try {
        const protectedUrl = `http://127.0.0.1:${protectedServer.address().port}/owner-only`;
        const customerDenied = await fetch(protectedUrl, {
          headers: { authorization: `Bearer ${(await request("/api/auth/login", "POST", {
            email: "avery@example.test",
            password: "a-long-unique-passphrase"
          })).body.data.token}` }
        });
        assert.equal(customerDenied.status, 403);

        const ownerAllowed = await fetch(protectedUrl, {
          headers: { authorization: `Bearer ${ownerResult.body.data.token}` }
        });
        assert.equal(ownerAllowed.status, 200);
        assert.equal((await ownerAllowed.json()).data.role, "owner");
      } finally {
        await new Promise(function (resolve, reject) {
          protectedServer.close(function (error) {
            if (error) return reject(error);
            return resolve();
          });
          protectedServer.closeAllConnections();
        });
      }
    });
  } finally {
    await new Promise(function (resolve, reject) {
      server.close(function (error) {
        if (error) return reject(error);
        return resolve();
      });
      server.closeAllConnections();
    });
    User.findOne = originalMethods.findOne;
    User.findById = originalMethods.findById;
    User.create = originalMethods.create;
    if (originalEnvironment.JWT_SECRET === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalEnvironment.JWT_SECRET;
    if (originalEnvironment.OWNER_REGISTRATION_CODE === undefined) delete process.env.OWNER_REGISTRATION_CODE;
    else process.env.OWNER_REGISTRATION_CODE = originalEnvironment.OWNER_REGISTRATION_CODE;
  }
});