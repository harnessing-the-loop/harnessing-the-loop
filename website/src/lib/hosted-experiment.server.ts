import { request as httpRequest } from "node:http";
import { Readable } from "node:stream";
import { handleComments } from "./comments.server";

const API = "/api/hosted-experiment";
const harnessIds = new Set([
  "opencode",
  "goose",
  "pi",
  "hermes",
  "openclaw",
  "claude-code",
  "codex",
]);
const pending = new Map<string, { verifier: string; returnTo: string; expires: number }>();
const sessions = new Map<string, { expires: number; subject: string }>();
const cookieOptions = "Path=/api/hosted-experiment; Secure; HttpOnly; SameSite=Lax";
const noCache = { "cache-control": "no-store" };

function json(body: object, status = 200) {
  return Response.json(body, { status, headers: noCache });
}

function cookie(request: Request, name: string) {
  return (
    request.headers.get("cookie")?.match(new RegExp(`(?:^|; )${name}=([A-Za-z0-9_-]+)`))?.[1] ?? ""
  );
}

function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function redirect(location: string, cookie?: string) {
  const headers = new Headers({ ...noCache, location, "referrer-policy": "no-referrer" });
  if (cookie) headers.append("set-cookie", cookie);
  return new Response(null, { headers, status: 303 });
}

function workerRequest(
  target: string,
  token: string,
  signal: AbortSignal,
  body?: string,
): Promise<Response> {
  const headers = {
    authorization: `Bearer ${token}`,
    ...(body && {
      "content-type": "application/json",
      "content-length": String(Buffer.byteLength(body)),
    }),
  };
  const method = body === undefined ? "GET" : "POST";
  if (!target.startsWith("/")) {
    return fetch(target, { method, headers, signal, redirect: "error", ...(body && { body }) });
  }
  return new Promise((resolve, reject) => {
    const upstream = httpRequest(
      { socketPath: target, path: "/run", method, headers, signal },
      (response) => {
        const status = response.statusCode ?? 502;
        if (status !== 200 || method === "GET") {
          response.resume();
          resolve(new Response(null, { status }));
          return;
        }
        resolve(new Response(Readable.toWeb(response) as ReadableStream<Uint8Array>, { status }));
      },
    );
    upstream.once("error", reject);
    upstream.end(body);
  });
}

async function parseRun(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" || !request.body) {
    return null;
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let input = "";
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        return null;
      }
      input += decoder.decode(value, { stream: true });
    }
    const value = JSON.parse(input + decoder.decode());
    const harnesses: unknown = value?.harnesses;
    const apiKey: unknown = value?.apiKey;
    if (
      !Array.isArray(harnesses) ||
      !harnesses.length ||
      new Set(harnesses).size !== harnesses.length ||
      harnesses.some((id) => !harnessIds.has(id)) ||
      typeof apiKey !== "string" ||
      !/^sk-ant-[a-zA-Z0-9_-]{12,500}$/.test(apiKey)
    )
      return null;
    return { harnesses, apiKey };
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function handleHostedExperiment(request: Request): Promise<Response | undefined> {
  const url = new URL(request.url);
  if (url.pathname !== API && !url.pathname.startsWith(API + "/")) return;
  const origin = process.env["HLT_STAGING_ORIGIN"] ?? "https://harnessingtheloop.com";
  if (
    !/^http:\/\/localhost:[0-9]{1,5}$/.test(origin) &&
    origin !== "https://harnessingtheloop.com"
  ) {
    return json({ enabled: false }, 503);
  }
  const callback = `${origin}${API}/google/callback`;
  const clientId = process.env["HLT_GOOGLE_CLIENT_ID"];
  const clientSecret = process.env["HLT_GOOGLE_CLIENT_SECRET"];
  const workerUrl = process.env["HLT_RUNNER_SOCKET"] ?? process.env["HLT_RUNNER_URL"];
  const workerToken = process.env["HLT_RUNNER_TOKEN"];
  if (!clientId || !clientSecret) {
    return json({ enabled: false }, 503);
  }

  const now = Date.now();
  for (const [id, attempt] of pending) if (attempt.expires <= now) pending.delete(id);
  for (const [id, session] of sessions) if (session.expires <= now) sessions.delete(id);
  const sessionId = cookie(request, "__Secure-hlt-session");
  const session = sessions.get(sessionId);
  const signedIn = !!session;

  if (url.pathname === API + "/comments") {
    return handleComments(request, origin, session?.subject);
  }

  if (request.method === "GET" && url.pathname === API) {
    if (!workerUrl || !workerToken) return json({ enabled: false }, 503);
    const test =
      origin.startsWith("http://localhost:") && process.env["HLT_STAGING_FIXTURE"] === "1";
    let ready = test;
    if (signedIn && !test) {
      try {
        const response = await workerRequest(workerUrl, workerToken, AbortSignal.timeout(6000));
        ready = response.status === 204;
      } catch {
        ready = false;
      }
    }
    return json({
      ready,
      enabled: true,
      mode:
        origin.startsWith("http://localhost:") && process.env["HLT_STAGING_FIXTURE"] === "1"
          ? "test"
          : "live",
      signedIn,
      ...(signedIn && {
        resultScope: btoa(
          String.fromCharCode(
            ...new Uint8Array(
              await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sessionId)),
            ),
          ),
        ),
      }),
    });
  }

  if (request.method === "GET" && url.pathname === API + "/google") {
    if (pending.size >= 1000) return json({ error: "Try signing in again in a few minutes." }, 429);
    const state = randomId();
    const verifier = randomId();
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    const challenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replaceAll("=", "");
    const from = url.searchParams.get("from");
    const returnTo =
      from === "comments"
        ? "research/001#issue-comments"
        : from === "experiments"
          ? "experiments/001#replication"
          : "research/001#issue-experiment";
    pending.set(state, { verifier, returnTo, expires: now + 600_000 });
    const authorization = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authorization.search = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: callback,
      scope: "openid",
      state,
      code_challenge: challenge,
      code_challenge_method: "S256",
    }).toString();
    return redirect(
      authorization.href,
      `__Secure-hlt-state=${state}; ${cookieOptions}; Max-Age=600`,
    );
  }

  if (request.method === "GET" && url.pathname === API + "/google/callback") {
    const state = cookie(request, "__Secure-hlt-state");
    const code = url.searchParams.get("code");
    const attempt = pending.get(state);
    if (!attempt || url.searchParams.get("state") !== state || !code) {
      return json({ error: "Sign-in expired. Return to the article and try again." }, 400);
    }
    pending.delete(state);
    try {
      const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: callback,
          code_verifier: attempt.verifier,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!tokenResponse.ok) return json({ error: "Google sign-in failed." }, 401);
      const tokens = (await tokenResponse.json()) as { access_token?: unknown };
      if (typeof tokens.access_token !== "string")
        return json({ error: "Google sign-in failed." }, 401);
      const userResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { authorization: `Bearer ${tokens.access_token}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (!userResponse.ok) return json({ error: "Google sign-in failed." }, 401);
      const user = (await userResponse.json()) as { sub?: unknown };
      if (typeof user.sub !== "string" || !user.sub)
        return json({ error: "Google sign-in failed." }, 401);
      if (sessions.size >= 5000 && !signedIn)
        return json({ error: "Try signing in again later." }, 429);
      sessions.delete(sessionId);
      const id = randomId();
      sessions.set(id, { expires: Date.now() + 3_600_000, subject: user.sub });
      const response = redirect(
        `${origin}/${attempt.returnTo}`,
        `__Secure-hlt-session=${id}; ${cookieOptions}; Max-Age=3600`,
      );
      response.headers.append("set-cookie", `__Secure-hlt-state=; ${cookieOptions}; Max-Age=0`);
      return response;
    } catch {
      return json({ error: "Google sign-in is temporarily unavailable." }, 502);
    }
  }

  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (request.headers.get("origin") !== origin)
    return json({ error: "Use the site to start a run." }, 403);
  if (url.pathname === API + "/sign-out") {
    sessions.delete(sessionId);
    return Response.json(
      { signedIn: false },
      {
        headers: {
          ...noCache,
          "set-cookie": `__Secure-hlt-session=; ${cookieOptions}; Max-Age=0`,
        },
      },
    );
  }
  if (url.pathname !== API) return json({ error: "Unknown route." }, 404);
  if (!signedIn) return json({ error: "Sign in before starting a live comparison." }, 401);
  if (!workerUrl || !workerToken) return json({ enabled: false }, 503);
  const run = await parseRun(request);
  if (!run)
    return json({ error: "Select distinct harnesses and enter an Anthropic API key." }, 400);

  try {
    const upstream = await workerRequest(
      workerUrl,
      workerToken,
      AbortSignal.any([request.signal, AbortSignal.timeout(1_200_000)]),
      JSON.stringify(run),
    );
    if (upstream.status === 409)
      return json({ error: "The runner is busy. Try again shortly." }, 409);
    if (!upstream.ok || !upstream.body)
      return json({ error: "The runner is temporarily unavailable." }, 502);
    return new Response(upstream.body, {
      headers: { ...noCache, "content-type": "application/x-ndjson; charset=utf-8" },
    });
  } catch {
    return json({ error: "The runner is temporarily unavailable." }, 502);
  }
}
