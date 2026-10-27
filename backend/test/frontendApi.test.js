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

test("frontend API helper leaves FormData content type unset", async function () {
  const browser = makeBrowserApi();
  browser.window.FormData = FormData;
  let requestedContentType = "unset";
  browser.window.fetch = async function (url, options) {
    requestedContentType = options.headers.get("Content-Type");
    return new Response(JSON.stringify({ success: true, data: { image: "/uploads/photo.jpg" } }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };
  const form = new FormData();
  form.append("image", new Blob(["x"], { type: "image/jpeg" }), "photo.jpg");
  await browser.window.apiRequest("/restaurants/aaaaaaaaaaaaaaaaaaaaaaaa/image", {
    method: "POST",
    body: form
  });
  assert.equal(requestedContentType, null);
});

test("frontend image URL helper keeps remote images and prefixes uploaded paths", function () {
  const browser = makeBrowserApi();
  assert.equal(
    browser.window.resolveRestaurantImageUrl("https://images.unsplash.com/photo.jpg"),
    "https://images.unsplash.com/photo.jpg"
  );
  assert.equal(
    browser.window.resolveRestaurantImageUrl("/uploads/photo.jpg"),
    "http://api.example.test/uploads/photo.jpg"
  );
  assert.equal(browser.window.resolveRestaurantImageUrl(""), "");
});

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

function createOwnerDashboardDom() {
  function createElement(tagName) {
    const listeners = {};
    const element = {
      tagName: String(tagName).toUpperCase(),
      children: [],
      className: "",
      id: "",
      dataset: {},
      style: {},
      _text: "",
      _html: "",
      get textContent() { return this._text; },
      set textContent(value) {
        this._text = String(value);
        this._html = this._text;
        this.children = [];
      },
      get innerHTML() { return this._html; },
      set innerHTML(value) {
        this._html = String(value);
        this._text = this._html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      },
      appendChild: function (child) { this.children.push(child); return child; },
      prepend: function (child) { this.children.unshift(child); return child; },
      replaceChildren: function () { this.children = []; this._html = ""; this._text = ""; },
      addEventListener: function (type, handler) {
        listeners[type] = listeners[type] || [];
        listeners[type].push(handler);
      },
      querySelector: function (selector) {
        if (selector === ".owner-edit-form" || selector === ".owner-add-dish-form") {
          const form = createElement("form");
          form.querySelector = function (innerSelector) {
            if (innerSelector === "button[type=submit]") return createElement("button");
            return createElement("input");
          };
          return form;
        }
        if (selector === "[data-owner-error]") {
          return this.children.find(function (child) { return child.dataset && child.dataset.ownerError; }) || null;
        }
        return null;
      }
    };
    return element;
  }

  const welcome = createElement("p");
  const container = createElement("div");
  const documentRef = {
    getElementById: function (id) {
      if (id === "owner-welcome-text") return welcome;
      if (id === "owner-restaurants-container") return container;
      return null;
    },
    createElement: createElement
  };
  return { document: documentRef, welcome: welcome, container: container };
}

test("owner dashboard renders restaurants returned by /restaurants/mine", async function () {
  const dom = createOwnerDashboardDom();
  let requestedPath = "";
  const browser = makeBrowserApi();
  let requestedAuthorization = "";
  browser.window.fetch = async function (url, options) {
    requestedAuthorization = options.headers.get("Authorization");
    return new Response(JSON.stringify({
      success: true,
      data: [{
        id: "6adf003d391d8fa6218b4661",
        name: "Golden Wok Noodle Lab",
        cuisine: "Chinese / Asian Street Food",
        vibe: "quick",
        budget: 500,
        rating: 4.5,
        emoji: "🍜",
        location: { address: "302 Chinatown Arcade, Market District" },
        description: "Sizzling wok-tossed noodles.",
        dishes: [{ name: "Spicy Dan Dan Noodles", price: 350 }],
        reviews: []
      }]
    }), { status: 200, headers: { "content-type": "application/json" } });
  };
  browser.window.setAuthSession({
    token: "owner-dashboard-token",
    user: { id: "6adf6c38626ea015816fa486", name: "Alice", role: "owner", email: "alice@goldenwok.com" }
  });

  const context = {
    window: browser.window,
    document: dom.document,
    CSS: { escape: function (value) { return String(value); } },
    getCurrentUser: function () { return { name: "Alice", role: "owner", email: "alice@goldenwok.com" }; },
    escapeHtml: browser.window.escapeHtml,
    apiRequest: async function (path, options) {
      requestedPath = path;
      return browser.window.apiRequest(path, options);
    }
  };
  context.window.addEventListener = function () {};
  vm.runInNewContext(
    fs.readFileSync(path.resolve(__dirname, "../../js/main.js"), "utf8") + "\nthis.renderOwnerDashboard = renderOwnerDashboard;",
    context
  );
  await context.renderOwnerDashboard({ name: "Alice", role: "owner" });

  assert.equal(requestedPath, "/restaurants/mine");
  assert.equal(requestedAuthorization, "Bearer owner-dashboard-token");
  assert.match(dom.welcome.textContent, /Alice/);
  assert.equal(dom.container.children.length, 1);
  assert.match(dom.container.children[0].innerHTML, /Golden Wok Noodle Lab/);
  assert.doesNotMatch(dom.container.children[0].innerHTML, /No restaurants are currently linked/);
});

test("owner dashboard shows an empty state when the owner endpoint returns no restaurants", async function () {
  const dom = createOwnerDashboardDom();
  const context = {
    window: { addEventListener: function () {} },
    document: dom.document,
    CSS: { escape: function (value) { return String(value); } },
    getCurrentUser: function () { return { name: "Alice", role: "owner" }; },
    escapeHtml: function (value) { return String(value || ""); },
    apiRequest: async function () { return { success: true, data: [] }; }
  };
  vm.runInNewContext(
    fs.readFileSync(path.resolve(__dirname, "../../js/main.js"), "utf8") + "\nthis.renderOwnerDashboard = renderOwnerDashboard;",
    context
  );
  await context.renderOwnerDashboard({ name: "Alice", role: "owner" });
  assert.equal(dom.container.children.length, 1);
  assert.equal(dom.container.children[0].textContent, "No restaurants are currently linked to this owner account.");
});
