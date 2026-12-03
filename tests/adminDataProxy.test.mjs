import { createRequire } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const handler = require("../api/admin/data.js");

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

test("admin data proxy rejects unsupported methods and resources", async () => {
  const methodResponse = mockResponse();
  await handler({ method: "POST", headers: {}, query: {} }, methodResponse);
  assert.equal(methodResponse.statusCode, 405);

  const resourceResponse = mockResponse();
  await handler({
    method: "GET",
    headers: { authorization: "Bearer token" },
    query: { resource: "anything" },
  }, resourceResponse);
  assert.equal(resourceResponse.statusCode, 400);

  const prototypeResourceResponse = mockResponse();
  await handler({
    method: "GET",
    headers: { authorization: "Bearer token" },
    query: { resource: "__proto__" },
  }, prototypeResourceResponse);
  assert.equal(prototypeResourceResponse.statusCode, 400);
});

test("admin data proxy forwards allowlisted resource query and bearer token", async () => {
  const previousFetch = globalThis.fetch;
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url: String(url), options };
    return {
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      text: async () => '{"searches":[],"total":0}',
    };
  };

  try {
    const response = mockResponse();
    await handler({
      method: "GET",
      headers: { authorization: "Bearer session-token" },
      query: { resource: "searches", page: "3", per_page: "25", q: "ambient" },
    }, response);
    const url = new URL(request.url);
    assert.equal(url.pathname, "/admin/searches");
    assert.equal(url.searchParams.get("page"), "3");
    assert.equal(url.searchParams.get("per_page"), "25");
    assert.equal(url.searchParams.get("q"), "ambient");
    assert.equal(request.options.headers.Authorization, "Bearer session-token");
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers["Cache-Control"], "no-store");
    assert.equal(response.body, '{"searches":[],"total":0}');
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("admin data proxy rejects invalid pagination", async () => {
  const response = mockResponse();
  await handler({
    method: "GET",
    headers: { authorization: "Bearer session-token" },
    query: { resource: "users", page: "0", per_page: "500" },
  }, response);
  assert.equal(response.statusCode, 400);
  assert.match(response.body.error, /pagination/);
});

test("admin users list does not require a user ID", async () => {
  const previousFetch = globalThis.fetch;
  let upstreamUrl;
  globalThis.fetch = async (url) => {
    upstreamUrl = new URL(url);
    return {
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      text: async () => '{"users":[{"id":"user-1"}],"total":1}',
    };
  };

  try {
    const response = mockResponse();
    await handler({
      method: "GET",
      headers: { authorization: "Bearer session-token" },
      query: { resource: "users", page: "1", per_page: "20" },
    }, response);
    assert.equal(response.statusCode, 200);
    assert.equal(upstreamUrl.pathname, "/admin/users");
    assert.equal(upstreamUrl.searchParams.has("user_id"), false);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("admin data proxy supports allowlisted per-user routes", async () => {
  const previousFetch = globalThis.fetch;
  let upstreamUrl;
  globalThis.fetch = async (url) => {
    upstreamUrl = new URL(url);
    return {
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      text: async () => '{"searches":[]}',
    };
  };

  try {
    const response = mockResponse();
    await handler({
      method: "GET",
      headers: { authorization: "Bearer session-token" },
      query: {
        resource: "userSearches",
        user_id: "44b3b03b-2e5e-47f4-9cb8-4a2d4d211a6e",
        page: "2",
        per_page: "50",
      },
    }, response);
    assert.equal(upstreamUrl.pathname, "/admin/users/44b3b03b-2e5e-47f4-9cb8-4a2d4d211a6e/searches");
    assert.equal(upstreamUrl.searchParams.get("page"), "2");
    assert.equal(upstreamUrl.searchParams.get("per_page"), "50");
    assert.equal(response.statusCode, 200);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("admin data proxy requires a user ID only for per-user resources", async () => {
  const response = mockResponse();
  await handler({
    method: "GET",
    headers: { authorization: "Bearer session-token" },
    query: { resource: "userSearches" },
  }, response);
  assert.equal(response.statusCode, 400);
  assert.match(response.body.error, /user ID/);
});
