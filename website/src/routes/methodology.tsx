import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHead, Section } from "@/components/site/page-head";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/methodology")({
  head: () =>
    seo(
      "Methodology",
      "How we compare harnesses on matched tasks with the same model and workspace.",
    ),
  component: Methodology,
});

const CHECKS = [
  { name: "Correctness", detail: "The brief accurately represents the supplied evidence." },
  { name: "Source traceability", detail: "Claims point to the interview notes or decision log." },
  {
    name: "Open decision",
    detail: "The brief preserves the decision the team still needs to make.",
  },
  {
    name: "Continuity",
    detail: "A teammate can identify the evidence and next step from the published brief.",
  },
] as const;

function Methodology() {
  return (
    <>
      <PageHead
        meta={<span>Methodology</span>}
        title="How we compare harnesses"
        lede="We swap the harness while keeping the task and model fixed. We document the environment, how we score outputs, and what the evidence can support."
      />

      <Section label="What stays fixed" id="sessions">
        <p>
          In the dependency pilot, seven harnesses received the same prompt and 37 files. Each
          started in a fresh directory from the same container image and used Claude Opus 5.5.
          The adapter supplied the provider interface each harness expected.
        </p>
        <p>
          A separate judge container used Claude Sonnet 5.5 and the official Workspace-Bench grader.
          It evaluated one report per harness against 21 published checks. We did not record
          comparable file-access traces across harnesses.
        </p>
        <p>
          <Link to="/experiments/$experimentId" params={{ experimentId: "001" }} hash="runs">
            See scores and verdicts from the local pilot
          </Link>
        </p>
      </Section>

      <Section label="Library brief checks" id="checks">
        <p>
          These checks describe the library workflow. The teammate handoff is a planned follow-up.
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Check</th>
                <th scope="col">What counts as a pass</th>
              </tr>
            </thead>
            <tbody>
              {CHECKS.map((check, index) => (
                <tr key={check.name}>
                  <td>
                    {index + 1}. {check.name}
                  </td>
                  <td>{check.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section label="Failures and errors" id="failures">
        <ul>
          <li>
            <strong>Timeouts count as failures.</strong> Keep timed-out runs in the denominator.
          </li>
          <li>
            <strong>Infrastructure errors are recorded separately.</strong> If the tooling breaks
            for reasons unrelated to the agent, log the error and document any retry.
          </li>
        </ul>
      </Section>

      <Section label="Hypotheses and findings" id="hypotheses">
        <h3>Hypothesis</h3>
        <p>
          The same model may produce different briefs depending on how the harness loads the skill
          and gathers evidence. Repeated runs will help us see whether an apparent difference
          recurs.
        </p>
        <h3>Findings</h3>
        <p>
          Both local pilot tasks have results. The dependency task used the 21 published
          Workspace-Bench-Lite rubrics. See the{" "}
          <Link to="/experiments/$experimentId" params={{ experimentId: "001" }}>
            experiment page
          </Link>{" "}
          for the measured outcome.
        </p>
      </Section>
    </>
  );
}
