import { randomBytes, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import type { Plugin } from "vite";
import { executeComparison } from "./execute-comparison";
import evidence from "./src/content/task-3-evidence.json";

const root = fileURLToPath(new URL("../", import.meta.url));
const ids = ["opencode", "goose", "pi", "hermes", "openclaw", "claude-code", "codex"];
const saved = new Map(ids.map((id, index) => [id, evidence.runs[index]!]));
type Emit = (event: Record<string, unknown>) => void;

async function replay(harnesses: string[], emit: Emit) {
  const judges: Promise<void>[] = [];
  for (const harness of harnesses) {
    emit({ type: "started", harness });
    await delay(1700);
    const run = saved.get(harness)!;
    emit({ type: "output", harness, artifact: run.artifact });
    judges.push(
      delay(850).then(() =>
        emit({
          type: "judged",
          harness,
          verdicts: run.verdicts,
        }),
      ),
    );
  }
  await Promise.all(judges);
}

export function localExperiment(): Plugin {
  let active = false;
  const sessions = new Map<string, number>();
  const sessionLifetime = 60 * 60;
  return {
    name: "local-experiment",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(
        "/api/local-experiment",
        async (req: IncomingMessage, res: ServerResponse) => {
          const password = process.env["LOCAL_EXPERIMENT_PASSWORD"];
          const task = process.env["WORKSPACE_BENCH_TASK_DIR"];
          const fixture = process.env["LOCAL_EXPERIMENT_TEST"] === "1";
          const mode = password && (task || fixture) ? (fixture ? "test" : "live") : "replay";
          const host = req.headers.host ?? "";
          const token = req.headers.cookie?.match(
            /(?:^|; )harness_local=([a-f0-9]{64})(?:;|$)/,
          )?.[1];
          const signedIn = !!token && (sessions.get(token) ?? 0) > Date.now();
          const json = (status: number, payload: object) => {
            res.writeHead(status, {
              "content-type": "application/json",
              "cache-control": "no-store",
            });
            res.end(JSON.stringify(payload));
          };
          if (
            !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
            !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "")
          ) {
            return json(403, { error: "Open the runner on localhost." });
          }
          if (req.method === "GET") return json(200, { mode, signedIn });
          if (req.method !== "POST") return json(405, { error: "Method not allowed." });
          if (
            req.headers.origin !== `http://${host}` ||
            req.headers["content-type"]?.split(";")[0] !== "application/json"
          ) {
            return json(403, { error: "Start the run from the local preview." });
          }
          let body: { action?: unknown; password?: unknown; harnesses?: unknown; apiKey?: unknown };
          try {
            const chunks: Buffer[] = [];
            let size = 0;
            for await (const chunk of req.iterator({ destroyOnReturn: false })) {
              const bytes = Buffer.from(chunk);
              size += bytes.length;
              if (size > 4096) return json(413, { error: "Request exceeds the size limit." });
              chunks.push(bytes);
            }
            const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString());
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
              return json(400, { error: "Invalid request." });
            }
            body = parsed;
          } catch {
            return json(400, { error: "Invalid request." });
          }
          if (body.action === "sign-in") {
            if (mode === "replay" || !password || typeof body.password !== "string") {
              return json(403, { error: "Local sign-in is unavailable." });
            }
            const expected = Buffer.from(password);
            const provided = Buffer.from(body.password);
            if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
              return json(401, { error: "Incorrect local password." });
            }
            for (const [id, expires] of sessions) {
              if (expires <= Date.now()) sessions.delete(id);
            }
            if (token) sessions.delete(token);
            const session = randomBytes(32).toString("hex");
            sessions.set(session, Date.now() + sessionLifetime * 1000);
            res.setHeader(
              "set-cookie",
              `harness_local=${session}; Path=/api/local-experiment; HttpOnly; SameSite=Strict; Max-Age=${sessionLifetime}`,
            );
            return json(200, { signedIn: true });
          }
          if (body.action === "sign-out") {
            if (token) sessions.delete(token);
            res.setHeader(
              "set-cookie",
              "harness_local=; Path=/api/local-experiment; HttpOnly; SameSite=Strict; Max-Age=0",
            );
            return json(200, { signedIn: false });
          }
          if (mode !== "replay" && !signedIn) {
            return json(401, { error: "Sign in before starting a live comparison." });
          }
          const harnesses = body.harnesses;
          if (
            !Array.isArray(harnesses) ||
            !harnesses.length ||
            harnesses.some((id) => !saved.has(id)) ||
            new Set(harnesses).size !== harnesses.length
          ) {
            return json(400, { error: "Select one or more distinct harnesses." });
          }
          const key = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
          if (mode !== "replay" && !/^sk-ant-[a-zA-Z0-9_-]{12,500}$/.test(key)) {
            return json(400, { error: "Enter a valid Anthropic API key." });
          }
          if (active) return json(409, { error: "A local comparison is already running." });
          active = true;
          res.writeHead(200, {
            "content-type": "application/x-ndjson; charset=utf-8",
            "cache-control": "no-store",
          });
          res.flushHeaders();
          const emit: Emit = (event) => {
            if (!res.destroyed) res.write(JSON.stringify(event) + "\n");
          };
          emit({ type: "mode", mode });
          try {
            if (mode === "live" && task) await executeComparison(root, harnesses, key, task, emit);
            else await replay(harnesses, emit);
            emit({ type: "finished" });
          } catch {
            emit({ type: "error", message: "The local comparison could not finish." });
          } finally {
            active = false;
            res.end();
          }
        },
      );
    },
  };
}
