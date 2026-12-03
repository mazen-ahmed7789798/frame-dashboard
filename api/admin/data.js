const ADMIN_API_BASE_URL = "https://frame-api-python.fastapicloud.dev";
const RESOURCE_PATHS = Object.freeze({
  users: "/admin/users",
  searches: "/admin/searches",
  playlists: "/admin/playlists/created",
});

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
  const path = Object.hasOwn(RESOURCE_PATHS, resource) ? RESOURCE_PATHS[resource] : null;
  if (!path) return sendError(response, 400, "Unsupported admin data resource.");

  const page = Number(readQueryValue(request.query?.page) || 1);
  const perPage = Number(readQueryValue(request.query?.per_page) || 20);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(perPage) || perPage < 1 || perPage > 100) {
    return sendError(response, 400, "Invalid pagination parameters.");
  }

  const upstreamUrl = new URL(path, ADMIN_API_BASE_URL);
  upstreamUrl.searchParams.set("page", String(page));
  upstreamUrl.searchParams.set("per_page", String(perPage));
  const query = readQueryValue(request.query?.q);
  if (resource === "searches" && typeof query === "string" && query.trim()) {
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
