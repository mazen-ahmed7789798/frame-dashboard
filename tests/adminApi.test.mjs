import test from "node:test";
import assert from "node:assert/strict";
import { hasSuperAdminRole, verifyAdminAccess } from "../js/adminApi.js";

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
    assert.equal(request.url, "https://frame-api-python.fastapicloud.dev/admin/me");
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
