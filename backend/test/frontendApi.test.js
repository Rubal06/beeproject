const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

function makeBrowserApi() {
  const storage = new Map();
  const events = [];
  const window = {
    location: { protocol: "http:", hostname: "127.0.0.1" },
    RESTAURANT_VIBE_API_BASE_URL: "http://api.example.test/api/",
    sessionStorage: {
      getItem: function (key) { return storage.has(key) ? storage.get(key) : null; },
      setItem: function (key, value) { storage.set(key, value); },
      removeItem: function (key) { storage.delete(key); }
    },
    dispatchEvent: function (event) { events.push(event.type); }
  };
  const context = {
    window: window,
    Headers: Headers,
    CustomEvent: class CustomEvent { constructor(type) { this.type = type; } }
  };
  const helperPath = path.resolve(__dirname, "../../js/api.js");
  vm.runInNewContext(fs.readFileSync(helperPath, "utf8"), context, { filename: helperPath });
  return { window: window, storage: storage, events: events };
}

test("frontend API helper uses configured base URL and bearer token", async function () {
  const browser = makeBrowserApi();
  let requestedUrl = "";
  let requestedAuthorization = "";
  browser.window.fetch = async function (url, options) {
    requestedUrl = url;
    requestedAuthorization = options.headers.get("Authorization");
    return new Response(JSON.stringify({ success: true, data: { token: "not-returned-to-console" } }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };
  browser.window.setAuthSession({ token: "unit-test-token", user: { id: "user-1", role: "customer" } });

  const response = await browser.window.apiRequest("/auth/me");
  assert.equal(requestedUrl, "http://api.example.test/api/auth/me");
  assert.equal(requestedAuthorization, "Bearer unit-test-token");
  assert.equal(response.data.token, "not-returned-to-console");
  assert.equal(browser.window.getStoredUser().role, "customer");
});

test("frontend API helper clears invalid sessions after a 401", async function () {
  const browser = makeBrowserApi();
  browser.window.fetch = async function () {
    return new Response(JSON.stringify({
      success: false,
      error: { code: "INVALID_TOKEN", message: "The authentication token is invalid or expired" }
    }), {
      status: 401,
      headers: { "content-type": "application/json" }
    });
  };
  browser.window.setAuthSession({ token: "expired-token", user: { id: "user-1", role: "customer" } });

  await assert.rejects(browser.window.apiRequest("/auth/me"), function (error) {
    assert.equal(error.status, 401);
    assert.equal(error.code, "INVALID_TOKEN");
    return true;
  });
  assert.equal(browser.window.getAuthToken(), null);
  assert.equal(browser.events.includes("restaurant-auth-expired"), true);
});

test("frontend restaurant loader replaces data, resolves ObjectId links, and clears stale data on failure", async function () {
  const records = [
    { id: "64b7f0a0e3c2a9d6f1b2c3d4", name: "Legacy Recovery Test" }
  ];
  let requestCount = 0;
  const context = {
    apiRequest: async function () {
      requestCount++;
      if (requestCount === 1) return { success: true, data: [records[0]] };
      if (requestCount === 2) return { success: true, data: [records[0], { id: "64b7f0a0e3c2a9d6f1b2c3d5", name: "Second Record" }] };
      throw new Error("service unavailable");
    },
    ApiError: class ApiError extends Error {}
  };
  const dataPath = path.resolve(__dirname, "../../js/data.js");
  vm.runInNewContext(fs.readFileSync(dataPath, "utf8"), context, { filename: dataPath });

  await vm.runInNewContext("loadRestaurants()", context);
  assert.equal(vm.runInContext("getRestaurantById('64b7f0a0e3c2a9d6f1b2c3d4').name", context), "Legacy Recovery Test");
  await vm.runInNewContext("loadRestaurants()", context);
  assert.equal(vm.runInContext("restaurantData.length", context), 2);
  await assert.rejects(vm.runInContext("loadRestaurants()", context), /service unavailable/);
  assert.equal(vm.runInContext("restaurantData.length", context), 0);
});
