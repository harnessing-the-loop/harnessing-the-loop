import { useEffect, useState } from "react";
import evidence from "@/content/task-3-evidence.json";

const harnessIds: Record<string, string> = {
  OpenCode: "opencode",
  Goose: "goose",
  Pi: "pi",
  "Hermes Agent": "hermes",
  OpenClaw: "openclaw",
  "Claude Code": "claude-code",
  "Codex CLI": "codex",
};
type Verdict = { status: string; evidence: string };
type Run = {
  id: string;
  label: string;
  status: string;
  artifact?: string;
  verdicts?: Verdict[];
  message?: string;
};
type Progress = {
  type: string;
  harness?: string;
  mode?: "live" | "replay";
  artifact?: string;
  verdicts?: Verdict[];
  message?: string;
};

export function LiveComparison({ selected }: { selected: readonly string[] }) {
  const [runs, setRuns] = useState<Run[]>([]);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Progress["mode"]>();
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/local-experiment", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (data?.mode === "live" || data?.mode === "replay") setMode(data.mode);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  function applyEvent(event: Progress) {
    if (event.type === "mode") setMode(event.mode);
    if (event.type === "finished") setFinished(true);
    if (event.type === "error") setError(event.message ?? "The comparison stopped.");
    if (!event.harness) return;
    setRuns((previous) =>
      previous.map((run) => {
        if (run.id !== event.harness) return run;
        switch (event.type) {
          case "started":
            return { ...run, status: "Running" };
          case "output":
            return {
              ...run,
              status: "Judging",
              ...(event.artifact !== undefined && { artifact: event.artifact }),
            };
          case "judged":
            return {
              ...run,
              status: "Complete",
              ...(event.verdicts && { verdicts: event.verdicts }),
            };
          case "failed":
            return { ...run, status: "Failed", message: event.message ?? "The harness failed." };
          case "judge_failed":
            return {
              ...run,
              status: "Judge failed",
              message: event.message ?? "The judge failed.",
            };
          default:
            return run;
        }
      }),
    );
  }

  async function start() {
    const queue = selected.flatMap((label) => {
      const id = harnessIds[label];
      return id ? [{ id, label, status: "Queued" }] : [];
    });
    if (!queue.length || busy) return;
    setRuns(queue);
    setFinished(false);
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/local-experiment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ harnesses: queue.map((run) => run.id) }),
      });
      if (!response.ok || !response.body) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error ?? "Could not start the local comparison.");
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = "";
      let ended = false;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          const lines = (pending + value).split("\n");
          pending = lines.pop() ?? "";
          for (const line of lines) {
            if (!line) continue;
            const event: Progress = JSON.parse(line);
            if (event.type === "finished" || event.type === "error") ended = true;
            applyEvent(event);
          }
        }
        if (!ended) throw new Error("The progress stream closed before the comparison finished.");
      } finally {
        reader.releaseLock();
      }
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The comparison could not finish.");
    } finally {
      setRuns((previous) =>
        previous.map((run) =>
          ["Queued", "Running", "Judging"].includes(run.status)
            ? { ...run, status: "Interrupted" }
            : run,
        ),
      );
      setBusy(false);
    }
  }

  return (
    <div className="live-comparison">
      <button
        type="button"
        className="cta primary"
        disabled={!selected.length || busy || !mode}
        onClick={start}
      >
        {busy
          ? "Comparison running"
          : mode === "replay"
            ? "Replay local comparison"
            : "Run local comparison"}
      </button>
      {mode && (
        <p className="muted">
          {mode === "replay" ? "Local replay of recorded outputs" : "Live local execution"}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {runs.length > 0 && (
        <ol className="live-comparison-runs">
          {runs.map((run) => (
            <li key={run.id}>
              <p className="live-comparison-row">
                <strong>{run.label}</strong>
                <span className="meta" role="status">
                  {run.status}
                </span>
              </p>
              {run.message && <p className="muted">{run.message}</p>}
              {run.artifact !== undefined && (
                <details>
                  <summary>Open {run.label} output</summary>
                  <pre tabIndex={0}>{run.artifact}</pre>
                </details>
              )}
              {run.verdicts && (
                <details>
                  <summary>
                    Open {run.label} rubric ·{" "}
                    {run.verdicts.filter((item) => item.status === "pass").length} of{" "}
                    {evidence.checks.length} passed
                  </summary>
                  <ol className="experiment-evidence-checks">
                    {evidence.checks.map((check) => {
                      const verdict = run.verdicts?.[check.index];
                      return (
                        <li key={check.index}>
                          <span className="meta">{verdict?.status ?? "Unverified"}</span>
                          <p>{check.rubric}</p>
                          {verdict?.evidence && <p className="muted">{verdict.evidence}</p>}
                        </li>
                      );
                    })}
                  </ol>
                </details>
              )}
            </li>
          ))}
        </ol>
      )}
      {finished && <p role="status">Comparison finished</p>}
    </div>
  );
}
