import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { harnessIds, invocation } from "./adapters.mjs";
import { prepare } from "./prepare.mjs";

const execute = promisify(execFile);
const smokeAdapter = fileURLToPath(new URL("./smoke.mjs", import.meta.url));
const smokeAdapters = new Map([
  ["smoke-pass", [smokeAdapter, "pass"]],
  ["smoke-fail", [smokeAdapter, "fail"]],
]);

const proxy = process.env.EXPERIMENT_PROXY_ORIGIN;
const mode = proxy ? "proxy" : "offline-smoke";
const benchmarkOutput = process.env.EXPERIMENT_BENCHMARK_OUTPUT;
if (benchmarkOutput && !/^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(benchmarkOutput)) {
  throw new Error("Invalid benchmark output filename");
}

function emit(event) {
  console.log(JSON.stringify({ mode, ...event }));
}

async function runAttempt({ harness, attempt }) {
  const started = performance.now();
  const output = join(attempt, "workspace", "output");
  emit({ event: "attempt_started", harness });
  try {
    const cwd = join(attempt, "workspace");
    const home = join(attempt, "home");
    const [command, args, env] = proxy
      ? await invocation(harness, {
          cwd, home, proxyOrigin: proxy, token: process.env.EXPERIMENT_PROXY_TOKEN,
          model: process.env.EXPERIMENT_MODEL,
          useOuterSandbox: process.env.EXPERIMENT_USE_OUTER_SANDBOX === "1",
        })
      : [process.execPath, smokeAdapters.get(harness), {
          PATH: "/usr/local/bin:/usr/bin:/bin", HOME: home,
        }];
    const child = execute(command, args, {
      cwd,
      env: { ...env, EXPERIMENT_OUTPUT: output },
      timeout: proxy ? 120_000 : 5000,
      maxBuffer: 8 * 1024 * 1024,
    });
    child.child.stdin.end();
    await child;
    let artifactPath = benchmarkOutput ?? "output/brief.md";
    let artifact;
    try {
      artifact = await readFile(join(cwd, artifactPath), "utf8");
    } catch (error) {
      if (!benchmarkOutput || error.code !== "ENOENT") throw error;
      artifactPath = join("output", benchmarkOutput);
      artifact = await readFile(join(cwd, artifactPath), "utf8");
    }
    emit({ event: "attempt_finished", harness, status: "completed", elapsedMs: Math.round(performance.now() - started), artifact, artifactPath });
    return true;
  } catch (error) {
    emit({
      event: "attempt_finished",
      harness,
      status: error.killed ? "timed_out" : "failed",
      elapsedMs: Math.round(performance.now() - started),
    });
    return false;
  }
}

async function main() {
  const [inputRoot = "/experiment", workRoot = "/work"] = process.argv.slice(2);
  if (proxy && (!process.env.EXPERIMENT_PROXY_TOKEN || !process.env.EXPERIMENT_MODEL)) {
    throw new Error("A comparison token and pinned model are required");
  }
  const attempts = await prepare(proxy ? new Set(harnessIds) : smokeAdapters, inputRoot, workRoot, Boolean(benchmarkOutput));
  let completed = 0;
  for (const attempt of attempts) {
    if (await runAttempt(attempt)) completed++;
  }
  emit({ event: "comparison_finished", completed, failed: attempts.length - completed });
  if (completed !== attempts.length) process.exitCode = 1;
}

main().catch((error) => {
  emit({ event: "comparison_rejected", reason: error.message });
  process.exitCode = 1;
});
