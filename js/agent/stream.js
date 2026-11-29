export async function streamAgentResponse(response, onEvent) {
  if (!response.body) throw new Error("Streaming is unavailable in this browser.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult = null;
  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
    const events = buffer.split("\n\n");
    buffer = events.pop() || "";
    for (const eventText of events) {
      const dataLine = eventText.split("\n").find((line) => line.startsWith("data:"));
      if (!dataLine) continue;
      const event = JSON.parse(dataLine.slice(5).trim());
      onEvent(event);
      if (event.type === "final") finalResult = event;
      if (event.type === "error") throw new Error(event.message || "Agent request failed.");
    }
    if (done) break;
  }
  return finalResult;
}
