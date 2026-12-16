import { useState } from "react";
import { LiveComparison } from "@/components/site/live-comparison";
import { ExperimentEvidence } from "@/components/site/experiment-evidence";
import { HARNESS_CANDIDATES } from "@/content/experiments";

export function ReplicationPreview() {
  const [selected, setSelected] = useState<readonly string[]>([]);

  return (
    <>
      <p>Workspace-Bench-Lite task 3 · Claude Opus 5.5 · 37 input files</p>
      <ExperimentEvidence />
      <fieldset className="replication-options">
        <legend className="meta muted">Select harnesses</legend>
        <div className="replication-grid">
          {HARNESS_CANDIDATES.map((harness) => (
            <label key={harness}>
              <input
                type="checkbox"
                checked={selected.includes(harness)}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  setSelected((previous) =>
                    checked ? [...previous, harness] : previous.filter((item) => item !== harness),
                  );
                }}
              />
              {harness}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="muted" role="status">
        {selected.length} selected{!import.meta.env.DEV && " · Hosted runs planned"}
      </p>
      {import.meta.env.DEV && <LiveComparison selected={selected} />}
    </>
  );
}
