import { config } from "./config.js";

export function hasSuperAdminRole(user) {
  return user?.app_metadata?.role === "super_admin";
}

export async function verifyAdminAccess(accessToken) {
  const response = await fetch(`${config.API_BASE_URL}/admin/me`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401) {
    return { authorized: false, reason: "unauthenticated" };
  }
  if (response.status === 403) {
    return { authorized: false, reason: "denied" };
  }
  if (!response.ok) {
    return { authorized: false, reason: "unavailable" };
  }

  let profile;
  try {
    profile = await response.json();
  } catch {
    return { authorized: false, reason: "unavailable" };
  }

  if (!profile || typeof profile !== "object" || Array.isArray(profile) || Object.keys(profile).length === 0) {
    return { authorized: false, reason: "denied" };
  }
  return { authorized: true, profile };
}

const rowKeys = {
  users: ["users", "items", "results", "records", "data"],
  searches: ["searches", "items", "results", "records", "data"],
  playlists: ["playlists", "created_playlists", "items", "results", "records", "data"],
};

function findRows(payload, resource) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return null;
  for (const key of rowKeys[resource]) {
    const value = payload[key];
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") {
      const rows = findRows(value, resource);
      if (rows) return rows;
    }
  }
  return null;
}

function findTotal(payload) {
  const containers = metadataContainers(payload);
  for (const container of containers) {
    for (const key of ["total", "total_count", "total_items", "count"]) {
      const value = container[key];
      if (Number.isSafeInteger(value) && value >= 0) return value;
    }
  }
  return null;
}

function metadataContainers(payload) {
  const containers = [];
  const pending = [payload];
  while (pending.length) {
    const value = pending.pop();
    if (!value || typeof value !== "object" || Array.isArray(value) || containers.includes(value)) continue;
    containers.push(value);
    pending.push(value.pagination, value.meta, value.data);
  }
  return containers;
}

export function normalizeAdminCollection(payload, resource, page, perPage) {
  if (!Object.hasOwn(rowKeys, resource)) throw new Error("Unsupported admin data resource.");
  const rows = findRows(payload, resource);
  if (!rows || rows.some((row) => !row || typeof row !== "object" || Array.isArray(row))) {
    throw new Error("The admin API returned an unexpected data format.");
  }

  const total = findTotal(payload);
  const explicitHasNext = metadataContainers(payload)
    .map((container) => container.has_next ?? container.hasNext)
    .find((value) => typeof value === "boolean");
  const hasNext = explicitHasNext ?? (total === null ? rows.length === perPage : page * perPage < total);
  return { rows, total, hasNext };
}

export async function getAdminData(accessToken, resource, options = {}) {
  if (!Object.hasOwn(rowKeys, resource)) throw new Error("Unsupported admin data resource.");
  if (typeof accessToken !== "string" || !accessToken.trim()) throw new Error("An active admin session is required.");

  const page = options.page || 1;
  const perPage = options.perPage || 20;
  const params = new URLSearchParams({
    resource,
    page: String(page),
    per_page: String(perPage),
  });
  if (resource === "searches" && options.query?.trim()) params.set("q", options.query.trim());

  const response = await fetch(`${config.API_BASE_URL}/admin/data?${params}`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    signal: options.signal,
  });
  if (response.status === 401) throw new Error("Your admin session has expired. Sign in again.");
  if (response.status === 403) throw new Error("Your account is not authorized to view this data.");

  let payload;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) throw new Error(`Admin API request failed (${response.status}).`);
    throw new Error("The admin API returned an invalid response.");
  }
  if (!response.ok) {
    const message = payload && typeof payload === "object" ? payload.detail || payload.error : null;
    throw new Error(`Admin API request failed (${response.status}): ${message || "Unknown error."}`);
  }
  return normalizeAdminCollection(payload, resource, page, perPage);
}
