import { useState } from "react";
import Markdown from "react-markdown";
import evidence from "@/content/task-3-evidence.json";

const { checks, runs } = evidence;

export function Task3Results() {
  const [check, setCheck] = useState(checks[1]);

  return (
    <div className="task-results">
      <figure className="task-chart">
        <figcaption>Rubric checks passed</figcaption>
        <p>One graded report per harness · {checks.length} checks per report</p>
        <ul className="task-score-list" aria-label="Passed checks by harness">
          {runs.map(({ label, verdicts }) => {
            const passed = verdicts.filter(({ status }) => status === "pass").length;
            return (
              <li key={label}>
                <span>{label}</span>
                <span className="task-score-track" aria-hidden="true">
                  <span style={{ width: `${(passed / checks.length) * 100}%` }} />
                </span>
                <span>
                  {passed}/{checks.length}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="task-score-axis" aria-hidden="true">
          <span>0</span>
          <span>{checks.length}</span>
        </div>
      </figure>

      <figure className="task-chart">
        <figcaption>Outcomes by rubric check</figcaption>
        <p>
          Click a check number to read its rubric. Scroll sideways to see every check on a narrow
          screen.
        </p>
        <div
          className="task-matrix-scroll"
          role="region"
          aria-label="Scrollable rubric outcomes"
          tabIndex={0}
        >
          <table className="task-matrix" aria-label="Rubric outcome by harness and check">
            <thead>
              <tr>
                <th scope="col">Harness</th>
                {checks.map((rubricCheck) => {
                  const { index } = rubricCheck;
                  return (
                    <th scope="col" key={index}>
                      <button
                        type="button"
                        aria-label={`Check ${index + 1}`}
                        aria-pressed={check?.index === index}
                        onClick={() => setCheck(rubricCheck)}
                      >
                        {index + 1}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {runs.map(({ label, verdicts }) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {verdicts.map(({ status }, index) => (
                    <td key={index} data-selected={check?.index === index}>
                      <span
                        className="task-verdict"
                        data-status={status}
                        aria-label={status}
                        role="img"
                      >
                        {status === "pass" ? "✓" : status === "fail" ? "×" : "?"}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="task-rubric-legend">
          <span>
            <span className="task-verdict" data-status="pass" aria-hidden="true">
              ✓
            </span>{" "}
            Pass
          </span>
          <span>
            <span className="task-verdict" data-status="fail" aria-hidden="true">
              ×
            </span>{" "}
            Fail
          </span>
        </p>
        <div className="task-selected-rubric" aria-live="polite">
          {check && <Markdown>{`**Check ${check.index + 1}** ${check.rubric}`}</Markdown>}
        </div>
      </figure>
    </div>
  );
}
