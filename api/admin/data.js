const ADMIN_API_BASE_URL = "https://frame-api-python.fastapicloud.dev";
const RESOURCE_PATHS = Object.freeze({
  users: "/admin/users",
  searches: "/admin/searches",
  linkedSearches: "/admin/searches/linked",
  playlists: "/admin/playlists/created",
  savedPlaylists: "/admin/playlists/saved",
  progress: "/admin/progress",
  userCreatedPlaylists: "/admin/playlists/created",
  userSavedPlaylists: "/admin/playlists/saved",
  userProgress: "/admin/progress",
});
const USER_PATH_RESOURCES = Object.freeze({
  userProfile: (userId) => `/admin/users/${encodeURIComponent(userId)}`,
  userSearches: (userId) => `/admin/users/${encodeURIComponent(userId)}/searches`,
});
const USER_ID_REQUIRED_RESOURCES = new Set([
  "userProfile", "userSearches", "userCreatedPlaylists", "userSavedPlaylists", "userProgress",
]);
const USER_ID_OPTIONAL_RESOURCES = new Set(["savedPlaylists", "progress", "linkedSearches"]);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function sendError(response, status, message) {
  return response.status(status).json({ error: message });
}

function readQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return sendError(response, 405, "Method not allowed.");
  }

  const authorization = request.headers?.authorization;
  if (typeof authorization !== "string" || !/^Bearer\s+\S+$/i.test(authorization)) {
    return sendError(response, 401, "A bearer token is required.");
  }

  const resource = readQueryValue(request.query?.resource);
  if (typeof resource !== "string" ||
      !Object.hasOwn(RESOURCE_PATHS, resource) && !Object.hasOwn(USER_PATH_RESOURCES, resource)) {
    return sendError(response, 400, "Unsupported admin data resource.");
  }
  const userId = readQueryValue(request.query?.user_id);
  const requiresUserId = USER_ID_REQUIRED_RESOURCES.has(resource);
  const acceptsOptionalUserId = USER_ID_OPTIONAL_RESOURCES.has(resource);
  if ((requiresUserId || acceptsOptionalUserId && userId) &&
      (typeof userId !== "string" || !UUID_PATTERN.test(userId))) {
    return sendError(response, 400, "A valid user ID is required.");
  }
  if (requiresUserId && !userId) return sendError(response, 400, "A valid user ID is required.");
  const path = Object.hasOwn(USER_PATH_RESOURCES, resource)
    ? USER_PATH_RESOURCES[resource](userId)
    : RESOURCE_PATHS[resource];

  const page = Number(readQueryValue(request.query?.page) || 1);
  const perPage = Number(readQueryValue(request.query?.per_page) || 20);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(perPage) || perPage < 1 || perPage > 100) {
    return sendError(response, 400, "Invalid pagination parameters.");
  }

  const upstreamUrl = new URL(path, ADMIN_API_BASE_URL);
  if (resource !== "userProfile") {
    upstreamUrl.searchParams.set("page", String(page));
    upstreamUrl.searchParams.set("per_page", String(perPage));
  }
  if (userId && !Object.hasOwn(USER_PATH_RESOURCES, resource)) {
    upstreamUrl.searchParams.set("user_id", userId);
  }
  const query = readQueryValue(request.query?.q);
  if (["searches", "linkedSearches"].includes(resource) && typeof query === "string" && query.trim()) {
    upstreamUrl.searchParams.set("q", query.trim().slice(0, 200));
  }

  let upstream;
  try {
    upstream = await fetch(upstreamUrl, {
      headers: {
        Accept: "application/json",
        Authorization: authorization,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown network error.";
    console.error("Admin data proxy request failed.", message);
    return sendError(response, 502, "Admin API is temporarily unavailable.");
  }

  response.status(upstream.status);
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Content-Type", upstream.headers.get("content-type") || "application/json");
  return response.send(await upstream.text());
}

module.exports = handler;
