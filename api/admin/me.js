const ADMIN_API_BASE_URL = "https://frame-api-python.fastapicloud.dev";

function sendError(response, status, message) {
  return response.status(status).json({ error: message });
}

async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return sendError(response, 405, "Method not allowed.");
  }

  const authorization = request.headers?.authorization;
  if (typeof authorization !== "string" || !/^Bearer\s+\S+$/i.test(authorization)) {
    return sendError(response, 401, "A bearer token is required.");
  }

  let upstream;
  try {
    upstream = await fetch(`${ADMIN_API_BASE_URL}/admin/me`, {
      headers: {
        Accept: "application/json",
        Authorization: authorization,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown network error.";
    console.error("Admin API proxy request failed.", message);
    return sendError(response, 502, "Admin API is temporarily unavailable.");
  }

  response.status(upstream.status);
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Content-Type", upstream.headers.get("content-type") || "application/json");
  return response.send(await upstream.text());
}

module.exports = handler;
