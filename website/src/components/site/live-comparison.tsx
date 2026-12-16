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
  mode?: "live" | "replay" | "test";
  artifact?: string;
  verdicts?: Verdict[];
  message?: string;
};

const resultStorageKey = "hlt-comparison-results";
type SavedComparison = { scope: string; mode: NonNullable<Progress["mode"]>; runs: Run[] };

export function LiveComparison({ selected }: { selected: readonly string[] }) {
  const hosted = !import.meta.env.DEV;
  const endpoint = hosted ? "/api/hosted-experiment" : "/api/local-experiment";
  const [checking, setChecking] = useState(true);
  const [ready, setReady] = useState(!hosted);
  const [resultScope, setResultScope] = useState("");
  const [runs, setRuns] = useState<Run[]>([]);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Progress["mode"]>();
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [comparisonMode, setComparisonMode] = useState<Progress["mode"]>();

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (data?.mode === "live" || data?.mode === "replay" || data?.mode === "test") {
          setMode(data.mode);
          setSignedIn(data.signedIn === true);
          if (hosted) setReady(data.ready === true);
          const scope = hosted ? data.resultScope : data.mode === "replay" ? "local-replay" : "";
          if (typeof scope !== "string" || !scope) return;
          setResultScope(scope);
          try {
            const saved = JSON.parse(
              sessionStorage.getItem(resultStorageKey) ?? "null",
            ) as SavedComparison | null;
            if (saved?.scope === scope && saved.mode === data.mode && Array.isArray(saved.runs)) {
              setRuns(saved.runs);
              setComparisonMode(saved.mode);
              setFinished(true);
            }
          } catch {
            // The active run can still be viewed when browser storage is unavailable.
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false);
      });
    return () => controller.abort();
  }, [endpoint, hosted]);

  useEffect(() => {
    if (!finished || busy || !comparisonMode || !resultScope || !runs.length) return;
    try {
      sessionStorage.setItem(
        resultStorageKey,
        JSON.stringify({
          scope: resultScope,
          mode: comparisonMode,
          runs,
        } satisfies SavedComparison),
      );
    } catch {
      // Results remain visible in the active page if browser storage is full or disabled.
    }
  }, [busy, comparisonMode, finished, resultScope, runs]);

  function applyEvent(event: Progress) {
    if (event.type === "mode") {
      setMode(event.mode);
      setComparisonMode(event.mode);
    }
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

  async function setSession(action: "sign-in" | "sign-out") {
    setAuthBusy(true);
    setError("");
    try {
      const response = await fetch(hosted ? endpoint + "/sign-out" : endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(action === "sign-in" ? { action, password } : { action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not update your session.");
      setSignedIn(result.signedIn === true);
      if (action === "sign-out") {
        try {
          sessionStorage.removeItem(resultStorageKey);
        } catch {
          // A new sign-in also gets a new result scope.
        }
        setResultScope("");
        setApiKey("");
        setRuns([]);
        setFinished(false);
      }
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not update your session.");
    } finally {
      setPassword("");
      setAuthBusy(false);
    }
  }

  async function start() {
    const queue = selected.flatMap((label) => {
      const id = harnessIds[label];
      return id ? [{ id, label, status: "Queued" }] : [];
    });
    if (
      !queue.length ||
      busy ||
      !ready ||
      !mode ||
      (mode !== "replay" && (!signedIn || !apiKey.trim()))
    )
      return;
    setRuns(queue);
    setFinished(false);
    setComparisonMode(mode);
    setError("");
    setBusy(true);
    try {
      const body = JSON.stringify({
        harnesses: queue.map((run) => run.id),
        ...(mode !== "replay" && { apiKey }),
      });
      setApiKey("");
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
      });
      if (response.status === 401) {
        setSignedIn(false);
        setRuns([]);
      }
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

  if (hosted && !mode) {
    return (
      <p>
        {checking
          ? "Checking runner availability…"
          : "Hosted runs will require an account and your own Anthropic API key."}
      </p>
    );
  }

  return (
    <div className="live-comparison">
      {mode &&
        mode !== "replay" &&
        (signedIn ? (
          <div className="live-credentials">
            <label>
              Anthropic API key
              <input
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={apiKey}
                disabled={busy}
                onChange={(event) => setApiKey(event.currentTarget.value)}
              />
            </label>
            <button
              type="button"
              disabled={busy || authBusy}
              onClick={() => void setSession("sign-out")}
            >
              Sign out
            </button>
          </div>
        ) : hosted ? (
          <a
            className="cta"
            href={
              endpoint +
              "/google?from=" +
              (location.pathname.startsWith("/experiments") ? "experiments" : "research")
            }
          >
            Sign in with Google
          </a>
        ) : (
          <form
            className="live-credentials"
            onSubmit={(event) => {
              event.preventDefault();
              void setSession("sign-in");
            }}
          >
            <label>
              Local runner password
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.currentTarget.value)}
              />
            </label>
            <button type="submit" disabled={!password || authBusy}>
              Sign in to run
            </button>
          </form>
        ))}
      {hosted && signedIn && !ready && (
        <p role="status">
          The VPS runner is preparing its images. Reload this page when it is ready.
        </p>
      )}
      <div className="live-comparison-actions">
        <button
          type="button"
          className="cta primary"
          disabled={
            !selected.length ||
            busy ||
            !mode ||
            authBusy ||
            !ready ||
            (mode !== "replay" && (!signedIn || !apiKey.trim()))
          }
          onClick={start}
        >
          {busy
            ? "Comparison running"
            : mode === "replay"
              ? "Replay local comparison"
              : mode === "test"
                ? "Test live run flow"
                : hosted
                  ? "Run selected harnesses"
                  : "Run local comparison"}
        </button>
        <a className="cta" href="#your-run-results">
          View your run results
        </a>
      </div>
      {mode && (
        <p className="muted">
          {mode === "replay"
            ? "Local replay of recorded outputs"
            : mode === "test"
              ? "Local test uses saved outputs and makes no provider calls"
              : hosted
                ? "Live execution · Uses your Anthropic API key"
                : "Live local execution"}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <section id="your-run-results" aria-labelledby="your-run-results-heading">
        <h3 id="your-run-results-heading">
          {comparisonMode === "replay"
            ? "Your replay results"
            : comparisonMode === "test"
              ? "Your test results"
              : "Your run results"}
        </h3>
        {runs.length === 0 ? (
          <p className="muted">
            No run results in this tab yet. Reports and rubric verdicts appear here when the run
            finishes.
          </p>
        ) : (
          <>
            <p>
              {runs.length} {runs.length === 1 ? "harness" : "harnesses"} selected for this
              comparison
            </p>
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
          </>
        )}
      </section>
      {finished && <p role="status">Comparison finished</p>}
    </div>
  );
}
