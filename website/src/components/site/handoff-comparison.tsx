import { useState } from "react";
import {
  FRESH_SESSION_PROMPT,
  HANDOFF_FILE,
  PILOT,
  SAMPLE_HANDOFF,
  workspaceFiles,
  type Condition,
} from "@/content/experiments";

/** Toggle between the two planned input workspaces. Shows inputs only, never results. */
export function HandoffComparison() {
  const [condition, setCondition] = useState<Condition>("without");
  const files = workspaceFiles(condition);

  return (
    <div>
      <fieldset className="segmented">
        <legend className="sr-only">Condition</legend>
        {PILOT.conditions.map((option) => (
          <label key={option.id}>
            <input
              type="radio"
              name="condition"
              value={option.id}
              checked={condition === option.id}
              onChange={() => setCondition(option.id)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </fieldset>
      <p className="muted" role="status" data-testid="condition-summary">
        {condition === "with"
          ? `${files.length} files: the same three, plus ${HANDOFF_FILE}.`
          : `${files.length} files and no handoff.`}
      </p>

      <div className="grid compare">
        <div className="panel col-half">
          <p className="meta">Workspace at the start of the fresh session</p>
          <ul className="tree" aria-label="File tree">
            <li>issues/001/</li>
            {files.map((file, index) => (
              <li key={file.name} data-added={file.added}>
                <span>
                  <span className="branch" aria-hidden="true">
                    {index === files.length - 1 ? "└── " : "├── "}
                  </span>
                  {file.name}
                </span>
                {file.added ? <span className="tag">Added</span> : null}
              </li>
            ))}
          </ul>
        </div>

        <div className="panel col-half">
          <p className="meta">Handoff</p>
          {condition === "with" ? (
            <div className="sample">
              <p className="meta sample-label">
                <span>Sample input</span>
                <span>{HANDOFF_FILE}</span>
              </p>
              <dl>
                {SAMPLE_HANDOFF.map((line) => (
                  <div key={line.label}>
                    <dt>{line.label}</dt>
                    <dd>{line.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : (
            <p>
              No {HANDOFF_FILE} in this condition. The agent starts with the three working files and nothing that says
              what was checked or what is still undecided.
            </p>
          )}
          {condition === "with" ? (
            <p className="muted" style={{ marginTop: 16 }}>
              Illustrative sample from Issue 001, not output from a run. It records the benchmark scope that was
              verified and the editorial choice that is still open.
            </p>
          ) : null}
        </div>
      </div>

      <div className="panel" style={{ marginTop: 32 }}>
        <p className="meta">Prompt, identical in both conditions</p>
        <blockquote className="quote">{FRESH_SESSION_PROMPT}</blockquote>
      </div>
    </div>
  );
}
