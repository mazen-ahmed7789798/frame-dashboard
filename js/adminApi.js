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
  searches: ["searches", "search_logs", "items", "results", "records", "data"],
  linkedSearches: ["searches", "linked_searches", "items", "results", "records", "data"],
  playlists: ["playlists", "created_playlists", "items", "results", "records", "data"],
  savedPlaylists: ["playlists", "saved_playlists", "items", "results", "records", "data"],
  progress: ["progress", "video_progress", "progress_records", "items", "results", "records", "data"],
  userSearches: ["searches", "user_searches", "search_logs", "items", "results", "records", "data"],
  userCreatedPlaylists: ["playlists", "created_playlists", "items", "results", "records", "data"],
  userSavedPlaylists: ["playlists", "saved_playlists", "items", "results", "records", "data"],
  userProgress: ["progress", "video_progress", "progress_records", "items", "results", "records", "data"],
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

const resourceTotalKeys = {
  users: ["total_users", "users_count", "user_count", "totalUsers", "usersCount"],
  searches: ["total_searches", "searches_count", "search_count", "totalSearches", "searchesCount"],
  linkedSearches: ["total_searches", "searches_count", "search_count"],
  playlists: ["total_playlists", "playlists_count", "playlist_count", "totalPlaylists", "playlistsCount"],
  savedPlaylists: ["total_playlists", "saved_playlists_count", "total_saved_playlists"],
  progress: ["total_progress", "progress_count", "total_video_progress"],
  userSearches: ["total_searches", "searches_count"],
  userCreatedPlaylists: ["total_playlists", "created_playlists_count"],
  userSavedPlaylists: ["total_playlists", "saved_playlists_count"],
  userProgress: ["total_progress", "progress_count"],
};

function findTotal(payload, resource) {
  const containers = metadataContainers(payload);
  const keys = ["total", "total_count", "total_items", "total_records", "totalRecords", "records_total", "count", ...(resourceTotalKeys[resource] || [])];
  for (const container of containers) {
    for (const key of keys) {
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
    pending.push(value.pagination, value.meta, value.data, value.stats, value.counts);
  }
  return containers;
}

export function normalizeAdminCollection(payload, resource, page, perPage) {
  if (!Object.hasOwn(rowKeys, resource)) throw new Error("Unsupported admin data resource.");
  const rows = findRows(payload, resource);
  if (!rows || rows.some((row) => !row || typeof row !== "object" || Array.isArray(row))) {
    throw new Error("The admin API returned an unexpected data format.");
  }

  const total = findTotal(payload, resource);
  const explicitHasNext = metadataContainers(payload)
    .map((container) => container.has_next ?? container.hasNext)
    .find((value) => typeof value === "boolean");
  const hasNext = explicitHasNext ?? (total === null ? rows.length === perPage : page * perPage < total);
  return { rows, total, hasNext };
}

async function readAdminResponse(response) {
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
  return payload;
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
  if (["searches", "linkedSearches"].includes(resource) && options.query?.trim()) {
    params.set("q", options.query.trim());
  }
  if (resource === "linkedSearches" && options.userId) params.set("user_id", options.userId);
  if (options.userId && [
    "userSearches", "userCreatedPlaylists", "userSavedPlaylists", "userProgress",
  ].includes(resource)) params.set("user_id", options.userId);

  const response = await fetch(`${config.API_BASE_URL}/admin/data?${params}`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    signal: options.signal,
  });
  const payload = await readAdminResponse(response);
  return normalizeAdminCollection(payload, resource, page, perPage);
}

export async function getAdminUser(accessToken, userId) {
  if (typeof accessToken !== "string" || !accessToken.trim()) throw new Error("An active admin session is required.");
  if (typeof userId !== "string" || !userId.trim()) throw new Error("A user ID is required.");
  const params = new URLSearchParams({ resource: "userProfile", user_id: userId });
  const response = await fetch(`${config.API_BASE_URL}/admin/data?${params}`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
  });
  const payload = await readAdminResponse(response);
  let profile = payload;
  for (let depth = 0; depth < 3; depth += 1) {
    if (!profile || typeof profile !== "object" || Array.isArray(profile)) break;
    const nested = profile.user || profile.profile || profile.data;
    if (!nested || typeof nested !== "object" || Array.isArray(nested)) break;
    profile = nested;
  }
  if (!profile || typeof profile !== "object" || Array.isArray(profile)) {
    throw new Error("The admin API returned an unexpected user profile.");
  }
  return profile;
}
