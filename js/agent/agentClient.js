import { streamAgentResponse } from "./stream.js";

export async function callAiAgent(question, options = {}) {
  const response = await fetch("/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
    signal: options.signal,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `AI request failed (${response.status}).`);
  }
  if (options.onEvent) return streamAgentResponse(response, options.onEvent);
  return response.json();
}
