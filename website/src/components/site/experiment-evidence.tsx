import { useId, useState } from "react";
import evidence from "@/content/task-3-evidence.json";

const dataset = `https://huggingface.co/datasets/Workspace-Bench/Workspace-Bench-Lite`;
const taskPath = `${evidence.revision}/task_lite_clean_en/3`;

export function ExperimentEvidence() {
  const selectorId = useId();
  const [selected, setSelected] = useState(evidence.runs[0]?.label ?? "");
  const run = evidence.runs.find((entry) => entry.label === selected) ?? evidence.runs[0];
  if (!run) return null;
  const passed = run.verdicts.filter((entry) => entry.status === "pass").length;

  return (
    <div className="experiment-evidence">
      <details>
        <summary>Inputs</summary>
        <div className="experiment-evidence-body" id="experiment-inputs">
          <h3 className="meta muted">Exact task prompt</h3>
          <blockquote>{evidence.taskPrompt}</blockquote>
          <dl className="experiment-evidence-parameters">
            <div>
              <dt>Executor model</dt>
              <dd>Claude Opus 5.5</dd>
            </div>
            <div>
              <dt>Workspace</dt>
              <dd>37 published files, copied fresh for each harness</dd>
            </div>
            <div>
              <dt>Runtime</dt>
              <dd>Shared Linux Docker image</dd>
            </div>
            <div>
              <dt>Expected output</dt>
              <dd>
                <code>{evidence.outputFile}</code>
              </dd>
            </div>
          </dl>
          <details>
            <summary>Open the 37 input files</summary>
            <ul className="experiment-evidence-files">
              {evidence.inputFiles.map(({ filename, stored_relpath }) => (
                <li key={filename}>
                  <a href={`${dataset}/blob/${taskPath}/${stored_relpath}`}>{filename}</a>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </details>

      <details>
        <summary>
          Rubric <span className="muted">21 checks</span>
        </summary>
        <div className="experiment-evidence-body" id="experiment-rubric">
          <p>
            These are the published checks. A separate Claude Code judge used Claude Sonnet 5.5.
          </p>
          <ol className="experiment-evidence-checks">
            {evidence.checks.map((check) => (
              <li key={check.index}>
                <span className="meta muted">{check.type}</span>
                <p>{check.rubric}</p>
              </li>
            ))}
          </ol>
          <a href={`${dataset}/blob/${taskPath}/metadata.json`}>Read the original task metadata</a>
        </div>
      </details>

      <details>
        <summary>
          Published outputs and verdicts <span className="muted">7 harnesses</span>
        </summary>
        <div className="experiment-evidence-body" id="experiment-outputs">
          <label htmlFor={selectorId} className="meta muted">
            Recorded run
          </label>
          <select
            id={selectorId}
            value={run.label}
            onChange={(event) => setSelected(event.currentTarget.value)}
          >
            {evidence.runs.map(({ label }) => (
              <option key={label}>{label}</option>
            ))}
          </select>
          <p>
            {passed} of {evidence.checks.length} checks passed
          </p>
          <details open>
            <summary>
              Report <span className="muted">Original Markdown</span>
            </summary>
            <pre tabIndex={0} aria-label={`${run.label} output`}>
              {run.artifact}
            </pre>
          </details>
          <details>
            <summary>Judge evidence by check</summary>
            <ol className="experiment-evidence-checks">
              {evidence.checks.map((check) => {
                const verdict = run.verdicts[check.index];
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
        </div>
      </details>
    </div>
  );
}
