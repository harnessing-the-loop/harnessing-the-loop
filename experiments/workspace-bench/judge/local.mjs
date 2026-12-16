import { spawn } from "node:child_process";
import { once } from "node:events";
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { startSandboxTransport } from "../../001/proxy/sandbox-transport.mjs";
import { createComparisonProxy } from "../../001/proxy/server.mjs";

const [taskDir, resultsFile] = process.argv.slice(2).map(item => resolve(item));
if (!taskDir || !resultsFile) throw new Error("Provide the staged task and execution results JSON.");
const execution = JSON.parse(await readFile(resultsFile, "utf8"));
const meta = JSON.parse(await readFile(join(taskDir, "rubrics.json"), "utf8"));
const [filename] = meta.output_files;
if (basename(filename) !== filename) throw new Error("Invalid task output filename");
const rows = execution.events.filter(event => event.event === "attempt_finished");
const successful = rows.filter(event => typeof event.artifact === "string");
if (!successful.length) throw new Error("No execution artifacts to judge.");

const input = createInterface({ input: process.stdin, terminal: false });
const [key] = await once(input, "line");
input.close();
process.stdin.pause();
const model = "claude-sonnet-5-5";
const check = await fetch("https://api.anthropic.com/v1/models/" + model, {
  headers: { "x-api-key": key.trim(), "anthropic-version": "2023-06-01" },
  signal: AbortSignal.timeout(15_000),
});
await check.body?.cancel();
if (!check.ok) throw new Error(`Judge model access check returned HTTP ${check.status}`);
const dir = await mkdtemp(join(tmpdir(), "workbench-judge-"));
const cases = join(dir, "cases");
const proxy = createComparisonProxy({
  upstream: "https://api.anthropic.com",
  apiKey: key.trim(),
  model, maxRequests: successful.length * 22, maxOutputTokens: 8192, ttlMs: 900_000,
});
const transport = await startSandboxTransport(proxy.server, dir);

try {
  const mounts = [];
  for (const event of successful) {
    if (!/^[a-z][a-z0-9-]*$/.test(event.harness)) throw new Error("Invalid harness ID");
    const dir = join(cases, event.harness);
    const output = join(dir, "output");
    await mkdir(output, { recursive: true });
    await chmod(dir, 0o777);
    await writeFile(join(dir, "metadata.json"), JSON.stringify({ ...meta, __metadata_path: "/original/metadata.json" }));
    await writeFile(join(output, filename), event.artifact);
    mounts.push("--mount", `type=bind,src=${output},dst=/cases/${event.harness}/output,readonly`);
  }
  const docker = spawn("docker", [
    "run", "--rm", "--read-only", "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
    ...transport.dockerArgs,
    "--tmpfs", "/tmp:rw,mode=1777", "--tmpfs", "/home/runner:rw,uid=1000,gid=1000,mode=0700",
    "--mount", `type=bind,src=${cases},dst=/cases`,
    "--mount", `type=bind,src=${join(taskDir, "workspace")},dst=/original/data,readonly`,
    ...mounts, "-e", "JUDGE_MODEL", "-e", "JUDGE_BASE_URL", "-e", "JUDGE_API_KEY",
    "-e", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1",
    ...(transport.command.length ? ["--entrypoint", "node"] : []),
    "harnessing-the-loop/workspace-bench-judge:dev",
    ...(transport.command.length ? [...transport.command, "/usr/local/bin/python", "/opt/workspace-bench/evaluation/src/agent_as_a_judge.py"] : []),
    "--task-dir", "/cases", "--eval-yaml", "/opt/workspace-bench/evaluation/runs/judge.yaml",
    "--parallel", "--workers", "3", "--max-retries", "1",
  ], {
    env: { ...process.env, JUDGE_MODEL: model, JUDGE_BASE_URL: transport.origin, JUDGE_API_KEY: proxy.token },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const clean = chunk => String(chunk).replaceAll(proxy.token, "[comparison token]");
  docker.stdout.on("data", chunk => process.stdout.write(clean(chunk)));
  docker.stderr.on("data", chunk => process.stderr.write(clean(chunk)));
  const [exitCode] = await once(docker, "close");

  const results = [];
  for (const row of rows) {
    const file = join(cases, row.harness, `rubrics_judge--${model}.json`);
    let raw;
    try {
      raw = JSON.parse(clean(await readFile(file, "utf8")));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    const checks = meta.rubrics.map((rubric, index) => {
      const type = meta.rubric_types[index];
      const verdict = !raw?.judge?.error && raw?.rubrics?.find(item => item.index === index);
      return { index, type, rubric, verdict: !verdict ? "unverified" : verdict.passed ? "pass" : "fail",
      ...(verdict ? { evidence: verdict.evidence } : {}) };
    });
    results.push({ harness: row.harness, execution: row.status, artifactPath: row.artifactPath ?? (row.artifact ? filename : null), judgeError: raw?.judge?.error ?? null, checks });
  }
  const file = join(dirname(resultsFile), basename(resultsFile, ".json") + "-rubrics.json");
  await writeFile(file, JSON.stringify({ task: meta.absolute_id, judgeModel: model, dockerExitCode: exitCode, results }, null, 2) + "\n");
  console.log("Rubrics saved to " + file);
  process.exitCode = results.some(result => result.checks.some(check => check.verdict !== "unverified")) ? 0 : 1;
} finally {
  proxy.revoke();
  proxy.server.closeAllConnections();
  proxy.server.close();
  await rm(dir, { recursive: true, force: true }).catch(error => {
    console.error("Temporary judge directory cleanup:", error.code);
  });
}
