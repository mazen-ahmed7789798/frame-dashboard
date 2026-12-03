import test from "node:test";
import assert from "node:assert/strict";
import { getAdminData, getAdminUser, hasSuperAdminRole, normalizeAdminCollection, verifyAdminAccess } from "../js/adminApi.js";

test("admin role check only accepts app_metadata role super_admin", () => {
  assert.equal(hasSuperAdminRole({ app_metadata: { role: "super_admin" } }), true);
  assert.equal(hasSuperAdminRole({ app_metadata: { role: "admin" } }), false);
  assert.equal(hasSuperAdminRole({ user_metadata: { role: "super_admin" } }), false);
  assert.equal(hasSuperAdminRole({}), false);
});

test("admin access check sends the Supabase session as a bearer token", async () => {
  const previousFetch = globalThis.fetch;
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, status: 200, json: async () => ({ id: "admin-1" }) };
  };
  try {
    const result = await verifyAdminAccess("supabase-session-token");
    assert.equal(request.url, "/api/admin/me");
    assert.equal(request.options.headers.Authorization, "Bearer supabase-session-token");
    assert.deepEqual(result, { authorized: true, profile: { id: "admin-1" } });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("admin access check denies forbidden users and rejects unusable responses", async () => {
  const previousFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => ({ ok: false, status: 403 });
    assert.deepEqual(await verifyAdminAccess("token"), { authorized: false, reason: "denied" });

    globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({}) });
    assert.deepEqual(await verifyAdminAccess("token"), { authorized: false, reason: "denied" });

    globalThis.fetch = async () => ({ ok: false, status: 503 });
    assert.deepEqual(await verifyAdminAccess("token"), { authorized: false, reason: "unavailable" });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("admin collections normalize paginated API responses", () => {
  assert.deepEqual(
    normalizeAdminCollection({ data: { items: [{ id: "user-1" }], pagination: { total: 45 } } }, "users", 2, 20),
    { rows: [{ id: "user-1" }], total: 45, hasNext: true },
  );
  assert.deepEqual(
    normalizeAdminCollection({ searches: [] }, "searches", 1, 20),
    { rows: [], total: null, hasNext: false },
  );
  assert.deepEqual(
    normalizeAdminCollection({ users: [{ id: "user-1" }], total_users: 43 }, "users", 1, 1),
    { rows: [{ id: "user-1" }], total: 43, hasNext: true },
  );
  assert.throws(
    () => normalizeAdminCollection({ unexpected: true }, "users", 1, 20),
    /unexpected data format/,
  );
});

test("admin data request includes resource, pagination, search, and bearer token", async () => {
  const previousFetch = globalThis.fetch;
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url: String(url), options };
    return {
      ok: true,
      status: 200,
      json: async () => ({ searches: [{ id: "search-1" }], total: 1 }),
    };
  };
  try {
    const data = await getAdminData("session-token", "searches", {
      page: 2,
      perPage: 10,
      query: "focus music",
    });
    const url = new URL(request.url, "https://dashboard.example");
    assert.equal(url.pathname, "/api/admin/data");
    assert.equal(url.searchParams.get("resource"), "searches");
    assert.equal(url.searchParams.get("page"), "2");
    assert.equal(url.searchParams.get("per_page"), "10");
    assert.equal(url.searchParams.get("q"), "focus music");
    assert.equal(request.options.headers.Authorization, "Bearer session-token");
    assert.deepEqual(data, { rows: [{ id: "search-1" }], total: 1, hasNext: false });
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("admin data errors include the upstream HTTP status and detail", async () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 500,
    json: async () => ({ detail: "Failed to load users" }),
  });
  try {
    await assert.rejects(
      getAdminData("session-token", "users"),
      /Admin API request failed \(500\): Failed to load users/,
    );
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("per-user admin requests include the user ID and normalize profile responses", async () => {
  const previousFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), options });
    if (requests.length === 1) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ searches: [{ query: "ambient" }], total: 1 }),
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ user: { id: "user-1", display_name: "Mina" } }),
    };
  };
  try {
    const userId = "44b3b03b-2e5e-47f4-9cb8-4a2d4d211a6e";
    const searches = await getAdminData("session-token", "userSearches", { userId, perPage: 100 });
    const profile = await getAdminUser("session-token", userId);
    const listUrl = new URL(requests[0].url, "https://dashboard.example");
    const profileUrl = new URL(requests[1].url, "https://dashboard.example");
    assert.equal(listUrl.searchParams.get("user_id"), userId);
    assert.equal(listUrl.searchParams.get("per_page"), "100");
    assert.equal(profileUrl.searchParams.get("resource"), "userProfile");
    assert.equal(profileUrl.searchParams.get("user_id"), userId);
    assert.deepEqual(searches.rows, [{ query: "ambient" }]);
    assert.deepEqual(profile, { id: "user-1", display_name: "Mina" });
  } finally {
    globalThis.fetch = previousFetch;
  }
});
