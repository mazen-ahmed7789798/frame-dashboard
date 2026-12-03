function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Method not allowed." });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) {
    return response.status(503).json({ error: "Supabase public configuration is not configured." });
  }

  response.setHeader("Cache-Control", "no-store");
  return response.status(200).json({ url, publishableKey });
}

module.exports = handler;
