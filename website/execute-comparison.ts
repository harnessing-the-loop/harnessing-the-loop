import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

type Emit = (event: Record<string, unknown>) => void;

export async function executeComparison(
  root: string,
  harnesses: string[],
  key: string,
  task: string,
  emit: Emit,
) {
  const scratch = await mkdtemp(join(tmpdir(), "harness-local-"));
  await mkdir(join(scratch, "runs"));
  function start(script: string, args: string[], env: NodeJS.ProcessEnv = {}) {
    const child = spawn(process.execPath, [join(root, script), ...args], {
      cwd: root,
      stdio: ["pipe", "pipe", "pipe"],
      env: {
        PATH: process.env["PATH"],
        HOME: process.env["HOME"],
        HLT_OFFLINE_SANDBOX: process.env["HLT_OFFLINE_SANDBOX"],
        ...env,
      },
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
