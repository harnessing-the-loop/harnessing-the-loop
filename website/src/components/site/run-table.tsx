import { Link } from "@tanstack/react-router";
import { formatCost, formatDuration, formatScore, NOT_RECORDED, type RunRecord } from "@/lib/runs";

/** Recorded runs, or the empty state while none exist. Unavailable actions are not rendered. */
export function RunTable({ runs }: { runs: readonly RunRecord[] }) {
  if (runs.length === 0) {
    return (
      <div className="empty">
        <h3>No runs recorded yet</h3>
        <p>
          The pilot has not been run. When it is, each run will appear here with its evidence, score, duration and
          cost. <Link to="/methodology">Read how runs will be checked</Link>.
        </p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table>
        <caption className="sr-only">Recorded runs</caption>
        <thead>
          <tr>
            <th scope="col">Run</th>
            <th scope="col">Evidence</th>
            <th scope="col">Score</th>
            <th scope="col">Duration</th>
            <th scope="col">Cost</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <tr key={run.id}>
              <td>
                {run.system} · {run.caseId} · {run.condition === "with" ? "With handoff" : "Without handoff"} · #
                {run.repetition}
              </td>
              <td>{run.evidenceUrl ? <a href={run.evidenceUrl}>View evidence</a> : NOT_RECORDED}</td>
              <td>{formatScore(run)}</td>
              <td>{formatDuration(run.durationSeconds)}</td>
              <td>{formatCost(run.cost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
