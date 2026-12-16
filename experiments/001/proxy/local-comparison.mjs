import { spawn } from "node:child_process";
import { once } from "node:events";
import { cp, copyFile, mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { startSandboxTransport } from "./sandbox-transport.mjs";
import { createComparisonProxy } from "./server.mjs";

const model = "claude-opus-5-5";
const harnesses = ["opencode", "goose", "pi", "hermes", "openclaw", "claude-code"];
const selection = process.argv.slice(2);
if (selection.length && (new Set(selection).size !== selection.length || selection.some(id => !harnesses.includes(id) && id !== "codex"))) {
  throw new Error("Choose unique Anthropic-compatible harness IDs.");
}
const selected = selection.length ? selection : harnesses;
const credentials = createInterface({ input: process.stdin, terminal: false });
const [key] = await once(credentials, "line");
credentials.close();
process.stdin.pause();

const modelCheck = await fetch("https://api.anthropic.com/v1/models/" + model, {
  headers: { "x-api-key": key.trim(), "anthropic-version": "2023-06-01" },
  signal: AbortSignal.timeout(15_000),
});
await modelCheck.body?.cancel();
if (!modelCheck.ok) throw new Error(`Anthropic model access check returned HTTP ${modelCheck.status}`);

const benchmark = process.env.WORKSPACE_BENCH_TASK_DIR;
const results = process.env.EXPERIMENT_RESULTS_DIR ?? fileURLToPath(new URL("../results/", import.meta.url));
const dir = await mkdtemp(join(tmpdir(), "harness-comparison-"));
const jobEvents = [];
const requests = [];
let current;
const proxy = createComparisonProxy({
  upstream: "https://api.anthropic.com",
  apiKey: key.trim(),
  model,
  maxRequests: selected.length * 10,
  maxOutputTokens: 4096,
  ttlMs: 900_000,
  bridgeAnthropicResponses: selected.includes("codex"),
  onUpstream: (request) => requests.push({ harness: current, ...request }),
});
const transport = await startSandboxTransport(proxy.server, dir);

try {
  const request = join(dir, "request.json");
  await writeFile(request, JSON.stringify({ harnesses: selected }));
  const root = fileURLToPath(new URL("../", import.meta.url));
  let inputs = join(root, "inputs");
  let benchmarkOutput;
  if (benchmark) {
    const manifest = JSON.parse(await readFile(join(benchmark, "manifest.json"), "utf8"));
    benchmarkOutput = manifest.expected_outputs[0];
    inputs = join(dir, "inputs");
    await cp(join(benchmark, "workspace"), inputs, { recursive: true });
    await copyFile(join(benchmark, "prompt.md"), join(inputs, "prompt.md"));
  }
  const child = spawn("docker", [
    "run", "--rm", "--read-only", "--cap-drop", "ALL",
    ...transport.dockerArgs,
    "--security-opt", "no-new-privileges",
    "--tmpfs", "/work:rw,uid=1000,gid=1000,mode=0700",
    "--tmpfs", "/tmp:rw,mode=1777",
    "--mount", `type=bind,src=${inputs},dst=/experiment/inputs,readonly`,
    "--mount", `type=bind,src=${request},dst=/experiment/request.json,readonly`,
    "--mount", `type=bind,src=${join(root, "sandbox")},dst=/experiment-code,readonly`,
    "-e", "EXPERIMENT_PROXY_ORIGIN", "-e", "EXPERIMENT_PROXY_TOKEN", "-e", "EXPERIMENT_MODEL",
    "-e", "EXPERIMENT_USE_OUTER_SANDBOX", "-e", "EXPERIMENT_BENCHMARK_OUTPUT",
    "--entrypoint", "node",
    "harnessing-the-loop/experiment-001-sandbox:dev",
    ...(transport.command.length ? [...transport.command, "node"] : []), "/experiment-code/run.mjs",
  ], {
    env: { ...process.env, EXPERIMENT_PROXY_ORIGIN: transport.origin,
      EXPERIMENT_PROXY_TOKEN: proxy.token, EXPERIMENT_MODEL: model,
      EXPERIMENT_USE_OUTER_SANDBOX: selected.includes("codex") ? "1" : "0",
      ...(benchmarkOutput ? { EXPERIMENT_BENCHMARK_OUTPUT: benchmarkOutput } : {}) },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const exit = once(child, "close");
  for await (const line of createInterface({ input: child.stdout })) {
    const event = JSON.parse(line);
    if (event.event === "attempt_started") current = event.harness;
    if (event.artifact) event.artifact = event.artifact.replaceAll(proxy.token, "[comparison token]");
    jobEvents.push(event);
    const { artifact, ...summary } = event;
    console.log(JSON.stringify(process.env.EXPERIMENT_STREAM_ARTIFACTS === "1" ? event : summary));
  }
  const [exitCode] = await exit;
  await mkdir(results, { recursive: true });
  const file = join(results, `opus-5-5-${new Date().toISOString().replaceAll(":", "-")}.json`);
  await writeFile(file, JSON.stringify({ model, harnesses: selected, exitCode, requests, events: jobEvents }, null, 2) + "\n");
  console.log("Results saved to " + file);
  process.exitCode = exitCode ?? 1;
} finally {
  proxy.revoke();
  proxy.server.closeAllConnections();
  proxy.server.close();
  await rm(dir, { recursive: true, force: true });
}
