const assert = require("node:assert/strict");
const { test } = require("node:test");
const app = require("../src/app");
const Restaurant = require("../src/models/Restaurant");

test("CORS allows configured local frontend origins and preflight requests", async function (suite) {
  const originalFind = Restaurant.find;
  Restaurant.find = async function () { return []; };
  const server = await new Promise(function (resolve) {
    const listener = app.listen(0, "127.0.0.1", function () { resolve(listener); });
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    await suite.test("GET /api/restaurants includes the exact allowed origin", async function () {
      const response = await fetch(`${baseUrl}/api/restaurants`, {
        headers: { Origin: "http://127.0.0.1:5500" }
      });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("access-control-allow-origin"), "http://127.0.0.1:5500");
      assert.deepEqual((await response.json()).data, []);
    });

    await suite.test("allows the 127.0.0.1 origin and auth/content-type preflight headers", async function () {
      const response = await fetch(`${baseUrl}/api/restaurants`, {
        method: "OPTIONS",
        headers: {
          Origin: "http://127.0.0.1:5500",
          "Access-Control-Request-Method": "PATCH",
          "Access-Control-Request-Headers": "authorization,content-type"
        }
      });

      assert.equal(response.status, 204);
      assert.equal(response.headers.get("access-control-allow-origin"), "http://127.0.0.1:5500");
      assert.match(response.headers.get("access-control-allow-methods"), /PATCH/);
      const allowedHeaders = response.headers.get("access-control-allow-headers").toLowerCase();
      assert.match(allowedHeaders, /authorization/);
      assert.match(allowedHeaders, /content-type/);
      assert.notEqual(response.headers.get("access-control-allow-origin"), "*");
    });

    await suite.test("allows localhost and applies CORS to parser errors", async function () {
      const localResponse = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: "http://localhost:5500" }
      });
      assert.equal(localResponse.status, 200);
      assert.equal(localResponse.headers.get("access-control-allow-origin"), "http://localhost:5500");

      const malformedJson = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: {
          Origin: "http://127.0.0.1:5500",
          "Content-Type": "application/json"
        },
        body: "{"
      });
      assert.equal(malformedJson.status, 400);
      assert.equal(malformedJson.headers.get("access-control-allow-origin"), "http://127.0.0.1:5500");
    });

    await suite.test("does not allow arbitrary origins", async function () {
      const response = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: "https://untrusted.invalid" }
      });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("access-control-allow-origin"), null);
    });
  } finally {
    await new Promise(function (resolve, reject) {
      server.close(function (error) {
        if (error) return reject(error);
        return resolve();
      });
      server.closeAllConnections();
    });
    Restaurant.find = originalFind;
  }
});
