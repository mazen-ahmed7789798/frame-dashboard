import { createRequire } from "node:module";
import test from "node:test";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const handler = require("../api/agent.js");

function mockResponse() {
  return {
    statusCode: 200,
    headers: {},
    chunks: [],
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    json(body) {
      this.body = body;
      return this;
    },
    write(chunk) {
      this.chunks.push(chunk);
    },
    end() {
      this.ended = true;
    },
  };
}

test("Vercel AI endpoint rejects methods other than POST", async () => {
  const response = mockResponse();
  await handler({ method: "GET" }, response);
  assert.equal(response.statusCode, 405);
  assert.equal(response.body.error, "Method not allowed.");
});

test("Vercel AI endpoint validates question length", async () => {
  const response = mockResponse();
  await handler({ method: "POST", body: { question: "  " } }, response);
  assert.equal(response.statusCode, 400);
});

test("Vercel AI endpoint reports a missing provider key", async () => {
  const previousProvider = process.env.LLM_PROVIDER;
  const previousKey = process.env.GEMINI_API_KEY;
  process.env.LLM_PROVIDER = "gemini";
  delete process.env.GEMINI_API_KEY;
  try {
    const response = mockResponse();
    await handler({ method: "POST", body: { question: "Hello" } }, response);
    assert.equal(response.statusCode, 503);
    assert.match(response.body.error, /GEMINI_API_KEY/);
  } finally {
    if (previousProvider === undefined) delete process.env.LLM_PROVIDER;
    else process.env.LLM_PROVIDER = previousProvider;
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  }
});

test("Vercel AI endpoint uses the server-side key and streams a final response", async () => {
  const previousProvider = process.env.LLM_PROVIDER;
  const previousKey = process.env.GEMINI_API_KEY;
  const previousModel = process.env.LLM_MODEL;
  const previousFetch = globalThis.fetch;
  process.env.LLM_PROVIDER = "gemini";
  process.env.GEMINI_API_KEY = "server-only-test-key";
  delete process.env.LLM_MODEL;
  let providerRequest;
  globalThis.fetch = async (url, options) => {
    providerRequest = { url, options };
    return {
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: "Hello from AI." }] } }] }),
    };
  };
  try {
    const response = mockResponse();
    await handler({ method: "POST", body: { question: "What does this dashboard show?" } }, response);
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers["Content-Type"], "text/event-stream; charset=utf-8");
    assert.match(providerRequest.url, /models\/gemini-3\.5-flash-lite:generateContent/);
    assert.match(providerRequest.options.headers["x-goog-api-key"], /server-only-test-key/);
    const requestBody = JSON.parse(providerRequest.options.body);
    const prompt = requestBody.systemInstruction.parts[0].text;
    assert.match(prompt, /not a general-purpose assistant/);
    assert.match(prompt, /Politely refuse unrelated requests/);
    assert.match(prompt, /clearly label them as sample\/demo/);
    assert.match(prompt, /Keep the project-only scope even after future data integrations/);
    assert.match(response.chunks.join(""), /"type":"final","text":"Hello from AI\."/);
    assert.equal(response.ended, true);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousProvider === undefined) delete process.env.LLM_PROVIDER;
    else process.env.LLM_PROVIDER = previousProvider;
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
    if (previousModel === undefined) delete process.env.LLM_MODEL;
    else process.env.LLM_MODEL = previousModel;
  }
});

test("Vercel AI endpoint supports Anthropic server-side credentials", async () => {
  const previousProvider = process.env.LLM_PROVIDER;
  const previousKey = process.env.LLM_API_KEY;
  const previousFetch = globalThis.fetch;
  process.env.LLM_PROVIDER = "anthropic";
  process.env.LLM_API_KEY = "server-only-test-key";
  let providerRequest;
  globalThis.fetch = async (url, options) => {
    providerRequest = { url, options };
    return {
      ok: true,
      json: async () => ({ content: [{ type: "text", text: "Hello from Anthropic." }] }),
    };
  };
  try {
    const response = mockResponse();
    await handler({ method: "POST", body: { question: "Hello" } }, response);
    assert.equal(response.statusCode, 200);
    assert.equal(providerRequest.options.headers["x-api-key"], "server-only-test-key");
    assert.match(response.chunks.join(""), /"type":"final","text":"Hello from Anthropic\."/);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousProvider === undefined) delete process.env.LLM_PROVIDER;
    else process.env.LLM_PROVIDER = previousProvider;
    if (previousKey === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = previousKey;
  }
});

test("Vercel AI endpoint reports provider status without exposing credentials", async () => {
  const previousProvider = process.env.LLM_PROVIDER;
  const previousKey = process.env.GEMINI_API_KEY;
  const previousModel = process.env.LLM_MODEL;
  const previousFetch = globalThis.fetch;
  process.env.LLM_PROVIDER = "gemini";
  process.env.GEMINI_API_KEY = "server-only-test-key";
  delete process.env.LLM_MODEL;
  globalThis.fetch = async () => ({ ok: false, status: 404 });
  try {
    const response = mockResponse();
    await handler({ method: "POST", body: { question: "Hello" } }, response);
    assert.equal(response.statusCode, 502);
    assert.match(response.body.error, /Gemini request failed \(404\).*gemini-3\.5-flash-lite/);
    assert.doesNotMatch(JSON.stringify(response.body), /server-only-test-key/);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousProvider === undefined) delete process.env.LLM_PROVIDER;
    else process.env.LLM_PROVIDER = previousProvider;
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
    if (previousModel === undefined) delete process.env.LLM_MODEL;
    else process.env.LLM_MODEL = previousModel;
  }
});
