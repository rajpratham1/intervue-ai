// Intervue AI — Vercel serverless proxy for the Groq chat API.
//
// The Groq API key lives ONLY in the GROQ_API_KEY environment variable
// (Vercel project settings). It is never sent to the browser and never
// committed to the repository.
//
// Request  (POST, JSON): { model, messages, temperature?, max_tokens?,
//                          stream?, response_format? }
// Response: Groq's response passed through as-is — an SSE stream when
//           stream=true, otherwise JSON. Errors keep Groq's status code.

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// Only the models the UI offers may be used through this endpoint.
// Groq retired the Llama 3.3 70B / 3.1 8B models from free/developer plans
// (Aug 2026); the current production models are the GPT-OSS pair.
const ALLOWED_MODELS = new Set([
  "openai/gpt-oss-120b", // default: deepest follow-ups (~500 tok/s)
  "openai/gpt-oss-20b", // fastest option (~1000 tok/s)
]);

const MAX_MESSAGES = 60; // interview + report comfortably fits
const MAX_MESSAGE_CHARS = 20000; // resume + transcript headroom
const MAX_TOKENS_CAP = 4500; // headroom: reasoning tokens count too

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(obj));
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed. Use POST." });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return sendJson(res, 500, {
      error:
        "GROQ_API_KEY is not set on the server. Add it in Vercel → " +
        "Project → Settings → Environment Variables, then redeploy.",
    });
  }

  // Vercel parses JSON bodies automatically; be tolerant if it arrives raw.
  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return sendJson(res, 400, { error: "Request body must be valid JSON." });
    }
  }
  if (!body || typeof body !== "object") {
    return sendJson(res, 400, { error: "Request body must be a JSON object." });
  }

  const { model, messages } = body;
  if (!ALLOWED_MODELS.has(model)) {
    return sendJson(res, 400, {
      error: "Model not allowed. Use one of: " + [...ALLOWED_MODELS].join(", "),
    });
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return sendJson(res, 400, { error: "messages must be a non-empty array." });
  }
  if (messages.length > MAX_MESSAGES) {
    return sendJson(res, 400, { error: "Too many messages (max " + MAX_MESSAGES + ")." });
  }
  for (const m of messages) {
    if (
      !m ||
      typeof m !== "object" ||
      !["system", "user", "assistant"].includes(m.role) ||
      typeof m.content !== "string" ||
      m.content.length > MAX_MESSAGE_CHARS
    ) {
      return sendJson(res, 400, {
        error: "Each message needs role (system|user|assistant) and string content.",
      });
    }
  }

  const temperature =
    typeof body.temperature === "number"
      ? Math.min(2, Math.max(0, body.temperature))
      : 0.7;
  const maxTokens = Math.min(
    MAX_TOKENS_CAP,
    Math.max(1, Math.floor(body.max_tokens) || 320)
  );
  const stream = body.stream === true;

  const payload = {
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
    stream,
    // GPT-OSS are reasoning models: keep reasoning minimal so first-token
    // latency stays low and reasoning never leaks into the spoken reply.
    reasoning_effort: "low",
  };
  // Interview turns pass stop sequences (speaker labels) so the model can
  // never simulate the candidate's side of the conversation.
  if (Array.isArray(body.stop)) {
    const stop = body.stop
      .filter((x) => typeof x === "string" && x.length > 0 && x.length <= 40)
      .slice(0, 4);
    if (stop.length) payload.stop = stop;
  }
  // Report generation asks Groq for strict JSON; pass that through.
  if (
    body.response_format &&
    typeof body.response_format === "object" &&
    body.response_format.type === "json_object"
  ) {
    payload.response_format = { type: "json_object" };
  }

  let upstream;
  try {
    upstream = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + apiKey,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    return sendJson(res, 502, {
      error: "Could not reach Groq: " + (err && err.message ? err.message : "network error"),
    });
  }

  // Pass Groq's status through so the UI can show 401 / 429 etc. correctly.
  res.statusCode = upstream.status;

  if (!stream || !upstream.ok || !upstream.body) {
    const text = await upstream.text();
    res.setHeader(
      "Content-Type",
      upstream.headers.get("content-type") || "application/json"
    );
    return res.end(text);
  }

  // Streaming: forward SSE chunks as they arrive (no buffering) so the
  // interviewer's reply appears token-by-token with minimal latency.
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  if (typeof res.flushHeaders === "function") res.flushHeaders();

  const reader = upstream.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
  } catch {
    // Client disconnected or upstream dropped mid-stream; nothing useful
    // can be sent on an already-open SSE response.
  } finally {
    res.end();
  }
};
