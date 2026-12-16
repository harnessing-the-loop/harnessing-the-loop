import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { executeComparison } from "./execute-comparison.ts";

const secret = process.env["HLT_RUNNER_TOKEN"];
const task = process.env["WORKSPACE_BENCH_TASK_DIR"];
const host = process.env["HLT_WORKER_HOST"] ?? "127.0.0.1";
const port = Number(process.env["HLT_WORKER_PORT"] ?? "41874");
const socket = process.env["HLT_WORKER_SOCKET"];
const root = fileURLToPath(new URL("../", import.meta.url));
const harnessIds = new Set([
  "opencode",
  "goose",
  "pi",
  "hermes",
  "openclaw",
  "claude-code",
  "codex",
]);

if (!secret || secret.length < 32 || !task)
  throw new Error("Runner token and task directory are required.");

process.env["HLT_OFFLINE_SANDBOX"] = "1";

const expected = Buffer.from(`Bearer ${secret}`);
let active = false;
const inspect = promisify(execFile);

async function imagesReady() {
  try {
    await inspect(
      "docker",
      [
        "image",
        "inspect",
        "harnessing-the-loop/experiment-001-sandbox:dev",
        "harnessing-the-loop/workspace-bench-judge:dev",
      ],
      { timeout: 5000 },
    );
    return true;
  } catch {
    return false;
  }
}
const server = createServer(async (req, res) => {
  const reply = (status: number) => res.writeHead(status, { "cache-control": "no-store" }).end();
  if (req.url !== "/run" || (req.method !== "GET" && req.method !== "POST")) return reply(404);
  const provided = Buffer.from(req.headers.authorization ?? "");
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected))
    return reply(401);
  if (!(await imagesReady())) return reply(503);
  if (req.method === "GET") return reply(204);
  if (active) return reply(409);
  let body: { harnesses: string[]; apiKey: string };
  try {
    let chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      const buffer = Buffer.from(chunk);
      size += buffer.length;
      if (size > 4096) return reply(413);
      chunks.push(buffer);
    }
    body = JSON.parse(Buffer.concat(chunks).toString());
    chunks = [];
    if (
      !Array.isArray(body.harnesses) ||
      !body.harnesses.length ||
      new Set(body.harnesses).size !== body.harnesses.length ||
      body.harnesses.some((id) => !harnessIds.has(id)) ||
      typeof body.apiKey !== "string" ||
      !/^sk-ant-[a-zA-Z0-9_-]{12,500}$/.test(body.apiKey)
    ) {
      return reply(400);
    }
  } catch {
    return reply(400);
  }
  if (active) return reply(409);
  active = true;
  res.writeHead(200, {
    "content-type": "application/x-ndjson; charset=utf-8",
    "cache-control": "no-store",
  });
  res.flushHeaders();
  const emit = (event: Record<string, unknown>) => {
    if (!res.destroyed) res.write(JSON.stringify(event) + "\n");
  };
  try {
    emit({ type: "mode", mode: "live" });
    await executeComparison(root, body.harnesses, body.apiKey, task, emit);
    emit({ type: "finished" });
  } catch {
    emit({ type: "error", message: "The hosted comparison could not finish." });
  } finally {
    active = false;
    res.end();
  }
});

if (socket) server.listen(socket);
else server.listen(port, host);
