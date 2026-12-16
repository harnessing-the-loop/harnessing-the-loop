import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import type { Plugin } from "vite";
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

async function live(harnesses: string[], key: string, task: string, emit: Emit) {
  const scratch = await mkdtemp(join(tmpdir(), "harness-local-"));
  await mkdir(join(scratch, "runs"));
  function start(script: string, args: string[], env: NodeJS.ProcessEnv = {}) {
    const child = spawn(process.execPath, [join(root, script), ...args], {
      cwd: root,
      stdio: ["pipe", "pipe", "pipe"],
      env: { PATH: process.env["PATH"], HOME: process.env["HOME"], ...env },
    });
    child.stdin.on("error", () => {});
    child.stdin.end(key + "\n");
    return child;
  }

  let judges = Promise.resolve();
  try {
    const child = start("experiments/001/proxy/local-comparison.mjs", harnesses, {
      WORKSPACE_BENCH_TASK_DIR: task,
      EXPERIMENT_RESULTS_DIR: join(scratch, "runs"),
      EXPERIMENT_STREAM_ARTIFACTS: "1",
    });
    const closed = once(child, "close");
    child.stderr.resume();
    const seen = new Set<string>();
    for await (const line of createInterface({ input: child.stdout })) {
      if (!line.startsWith("{")) continue;
      const event = JSON.parse(line);
      const harness = event.harness;
      if (!harnesses.includes(harness)) continue;
      if (event.event === "attempt_started") emit({ type: "started", harness });
      if (event.event !== "attempt_finished") continue;
      seen.add(harness);
      if (typeof event.artifact !== "string") {
        emit({
          type: "failed",
          harness,
          message:
            event.status === "timed_out"
              ? "The harness timed out."
              : "The harness produced no report.",
        });
        continue;
      }
      emit({ type: "output", harness, artifact: event.artifact });
      judges = judges.then(async () => {
        try {
          const candidate = join(scratch, harness + ".json");
          await writeFile(candidate, JSON.stringify({ events: [event] }));
          const judge = start("experiments/workspace-bench/judge/local.mjs", [task, candidate]);
          judge.stdout.resume();
          judge.stderr.resume();
          await once(judge, "close");
          const result = JSON.parse(
            await readFile(join(scratch, harness + "-rubrics.json"), "utf8"),
          ).results[0];
          if (
            !result ||
            result.judgeError ||
            result.checks.every((item: { verdict: string }) => item.verdict === "unverified")
          ) {
            throw new Error("No judge verdicts");
          }
          emit({
            type: "judged",
            harness,
            verdicts: result.checks.map((check: { verdict: string; evidence?: string }) => ({
              status: check.verdict,
              evidence: check.evidence ?? "",
            })),
          });
        } catch {
          emit({
            type: "judge_failed",
            harness,
            message: "The judge did not return usable verdicts.",
          });
        }
      });
    }
    await closed;
    for (const harness of harnesses) {
      if (!seen.has(harness))
        emit({
          type: "failed",
          harness,
          message: "The comparison ended before this harness finished.",
        });
    }
  } finally {
    await judges;
    await rm(scratch, { recursive: true, force: true });
  }
}

export function localExperiment(): Plugin {
  let active = false;
  return {
    name: "local-experiment",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(
        "/api/local-experiment",
        async (req: IncomingMessage, res: ServerResponse) => {
          const key = process.env["ANTHROPIC_API_KEY"];
          const task = process.env["WORKSPACE_BENCH_TASK_DIR"];
          const mode = key && task ? "live" : "replay";
          const json = (status: number, payload: object) => {
            res.writeHead(status, {
              "content-type": "application/json",
              "cache-control": "no-store",
            });
            res.end(JSON.stringify(payload));
          };
          if (req.method === "GET") return json(200, { mode });
          if (req.method !== "POST") return json(405, { error: "Method not allowed." });
          const host = req.headers.host ?? "";
          if (
            !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
            req.headers.origin !== `http://${host}` ||
            req.headers["content-type"]?.split(";")[0] !== "application/json"
          ) {
            return json(403, { error: "Start the run from the local preview." });
          }
          let harnesses: string[];
          try {
            const chunks: Buffer[] = [];
            let size = 0;
            for await (const chunk of req.iterator({ destroyOnReturn: false })) {
              const bytes = Buffer.from(chunk);
              size += bytes.length;
              if (size > 1024) return json(413, { error: "Request exceeds the size limit." });
              chunks.push(bytes);
            }
            const value = JSON.parse(Buffer.concat(chunks).toString()).harnesses;
            if (
              !Array.isArray(value) ||
              !value.length ||
              value.some((id) => !saved.has(id)) ||
              new Set(value).size !== value.length
            ) {
              return json(400, { error: "Select one or more distinct harnesses." });
            }
            harnesses = value;
          } catch {
            return json(400, { error: "Invalid selection." });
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
            if (key && task) await live(harnesses, key, task, emit);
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
