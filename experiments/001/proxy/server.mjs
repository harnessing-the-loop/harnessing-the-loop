import { randomBytes, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { Writable } from "node:stream";
import { anthropicRequest, responsesStream } from "./anthropic-responses.mjs";

const routes = new Set(["/v1/chat/completions", "/v1/responses", "/v1/messages", "/v1/messages/count_tokens"]);
const MAX_BODY_BYTES = 2 * 1024 * 1024;

export function createComparisonProxy({
  upstream, apiKey, model, maxRequests = 60, ttlMs = 600_000, allowLocalHttp = false, maxOutputTokens, onUpstream, bridgeAnthropicResponses = false,
}) {
  const origin = new URL(upstream);
  const localHttp = allowLocalHttp && origin.hostname === "127.0.0.1" && origin.protocol === "http:";
  if ((!localHttp && origin.protocol !== "https:") || origin.href !== origin.origin + "/" ||
      typeof apiKey !== "string" || !apiKey || typeof model !== "string" || !model ||
      !Number.isSafeInteger(maxRequests) || maxRequests < 1 || !Number.isSafeInteger(ttlMs) || ttlMs < 1) {
    throw new Error("Invalid proxy configuration");
  }

  let credential = apiKey;
  const token = randomBytes(32).toString("base64url");
  const expected = Buffer.from(token);
  const lifecycle = new AbortController();
  const expiresAt = Date.now() + ttlMs;
  let remaining = maxRequests;

  function revoke() {
    credential = undefined;
    clearTimeout(expiration);
    lifecycle.abort();
  }
  const expiration = setTimeout(revoke, ttlMs);
  expiration.unref();

  const server = createServer(async (req, res) => {
    const reject = (status, message) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: { message } }));
    };
    const supplied = Buffer.from(req.headers.authorization?.replace(/^Bearer /, "") ?? req.headers["x-api-key"] ?? "");
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      return reject(401, "Invalid comparison token");
    }
    if (!credential || Date.now() >= expiresAt) return reject(410, "Comparison expired");
    const path = req.url?.split("?")[0];
    if (req.method === "GET" && path === "/v1/models") {
      res.setHeader("content-type", "application/json");
      return res.end(JSON.stringify({ object: "list", data: [{ id: model, object: "model" }] }));
    }
    if (req.method !== "POST" || !routes.has(path)) return reject(404, "Unsupported model route");
    const headers = { "content-type": "application/json" };
    const bridge = bridgeAnthropicResponses && path === "/v1/responses";
    if (bridge || path.startsWith("/v1/messages")) {
      headers["x-api-key"] = credential;
      headers["anthropic-version"] = "2023-06-01";
    } else {
      headers.authorization = `Bearer ${credential}`;
    }

    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) {
          res.setHeader("connection", "close");
          return reject(413, "Request too large");
        }
        chunks.push(chunk);
      }
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch {
        return reject(400, "Invalid request JSON");
      }
      if (body?.model !== model) return reject(403, "Model is pinned for this comparison");
      if (!credential || Date.now() >= expiresAt) return reject(410, "Comparison expired");
      if (remaining === 0) return reject(429, "Comparison request limit reached");
      remaining--;
      if (maxOutputTokens && path !== "/v1/messages/count_tokens") {
        const field = path === "/v1/responses" ? "max_output_tokens"
          : path === "/v1/chat/completions" && "max_completion_tokens" in body ? "max_completion_tokens"
          : "max_tokens";
        body[field] = Number.isSafeInteger(body[field]) && body[field] > 0
          ? Math.min(body[field], maxOutputTokens) : maxOutputTokens;
      }
      if (origin.hostname === "api.anthropic.com" && model === "claude-opus-5-5") {
        delete body.temperature;
        delete body.top_p;
      }

      if (bridge) {
        try {
          body = anthropicRequest(body);
        } catch {
          return reject(400, "Unsupported input for the experiment Responses bridge");
        }
      }
      const upstreamResponse = await fetch(new URL(bridge ? "/v1/messages" : path, origin), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.any([lifecycle.signal, AbortSignal.timeout(120_000)]),
      });
      if (!upstreamResponse.ok) {
        let detail;
        if (bridge && upstreamResponse.status === 400) {
          const error = await upstreamResponse.json().catch(() => null);
          detail = typeof error?.error?.message === "string"
            ? error.error.message.replaceAll(credential, "[provider key]").replaceAll(token, "[comparison token]").slice(0, 400)
            : undefined;
        } else {
          await upstreamResponse.body?.cancel();
        }
        onUpstream?.({ path, status: upstreamResponse.status, ...(detail ? { detail } : {}) });
        return reject(upstreamResponse.status, detail ?? "Model provider rejected the request");
      }
      onUpstream?.({ path, status: upstreamResponse.status });
      if (bridge) {
        const stream = responsesStream(await upstreamResponse.json());
        res.writeHead(200, { "content-type": "text/event-stream" });
        return res.end(stream);
      }
      res.writeHead(upstreamResponse.status, {
        "content-type": upstreamResponse.headers.get("content-type") ?? "application/json",
      });
      if (upstreamResponse.body) await upstreamResponse.body.pipeTo(Writable.toWeb(res));
      else res.end();
    } catch {
      if (!res.headersSent) reject(502, "Model provider unavailable");
      else res.destroy();
    }
  });
  server.once("close", revoke);
  return { server, token, revoke };
}
