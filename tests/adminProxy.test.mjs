import { createRequire } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const handler = require("../api/admin/me.js");

function mockResponse() {
  return {
    statusCode: 200,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    json(body) {
      this.body = body;
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    },
  };
}

test("admin proxy only allows GET requests", async () => {
  const response = mockResponse();
  await handler({ method: "POST", headers: {} }, response);
  assert.equal(response.statusCode, 405);
  assert.equal(response.headers.Allow, "GET");
});

test("admin proxy rejects requests without a bearer token", async () => {
  const response = mockResponse();
  await handler({ method: "GET", headers: {} }, response);
  assert.equal(response.statusCode, 401);
  assert.equal(response.body.error, "A bearer token is required.");
});

test("admin proxy requires and forwards a bearer token", async () => {
  const previousFetch = globalThis.fetch;
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return {
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      text: async () => '{"id":"admin-1"}',
    };
  };

  try {
    const response = mockResponse();
    await handler({ method: "GET", headers: { authorization: "Bearer session-token" } }, response);
    assert.equal(request.url, "https://frame-api-python.fastapicloud.dev/admin/me");
    assert.equal(request.options.headers.Authorization, "Bearer session-token");
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers["Cache-Control"], "no-store");
    assert.equal(response.body, '{"id":"admin-1"}');
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("admin proxy relays upstream authorization failures", async () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    status: 403,
    headers: new Headers({ "content-type": "application/json" }),
    text: async () => '{"error":"Forbidden"}',
  });

  try {
    const response = mockResponse();
    await handler({ method: "GET", headers: { authorization: "Bearer session-token" } }, response);
    assert.equal(response.statusCode, 403);
    assert.equal(response.body, '{"error":"Forbidden"}');
  } finally {
    globalThis.fetch = previousFetch;
  }
});
