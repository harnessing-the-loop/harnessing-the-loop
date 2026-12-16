import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { ReplicationPreview } from "@/components/site/replication-preview";
import { PageHead, Section } from "@/components/site/page-head";
import { Task3Results } from "@/components/site/task-3-results";
import { StatusLabel } from "@/components/site/status-label";
import { findExperiment, HARNESS_EXPERIMENT_PROMPT } from "@/content/experiments";
import { GITHUB_URL } from "@/content/site";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/experiments/$experimentId")({
  beforeLoad: ({ params }) => {
    const experiment = findExperiment(params.experimentId);
    if (!experiment) throw notFound();
    // 002 and 003 are outlines on the index, not pages of their own.
    if (!experiment.hasPage) throw redirect({ to: "/experiments", hash: experiment.id });
  },
  head: ({ params }) => {
    const experiment = findExperiment(params.experimentId);
    return experiment
      ? seo(`Experiment ${experiment.id}: ${experiment.title}`, experiment.question)
      : seo("Experiment not found", "This experiment does not exist.");
  },
  component: ExperimentPage,
});

function ExperimentPage() {
  const { experimentId } = Route.useParams();
  const experiment = findExperiment(experimentId);
  if (!experiment) return null;

  return (
    <>
      <PageHead
        back={
          <Link to="/experiments" className="back">
            ← All experiments
          </Link>
        }
        meta={
          <>
            <span>Experiment {experiment.id}</span>
            <StatusLabel status={experiment.status} />
          </>
        }
        title={experiment.title}
        lede={experiment.question}
      />

      <Section label="Dependency inventory task" id="inputs">
        <p>
          Each harness received the same prompt, 35 Markdown reports, one JavaScript package
          manifest, and one Maven build file. The deliverable was a deduplicated Markdown list
          of the project’s libraries and frameworks.
        </p>
        <p>
          <Link to="/research/$issueId" params={{ issueId: "001" }} hash="what-i-gave-each-agent">
            Read the task and file breakdown in Issue 001
          </Link>
        </p>
      </Section>

      <Section label="Experiment design" id="design">
        <p>
          Seven harnesses used Claude Opus 5.5 in fresh workspaces from the same container image.
          A separate judge graded one report per harness against 21 rubric checks. Repeated runs
          are planned.
        </p>
        <p>
          <Link to="/methodology">Read the methodology</Link>
          {" · "}
          <a href={`${GITHUB_URL}/tree/main/experiments/workspace-bench`}>Get the reproduction code</a>
        </p>
      </Section>

      <Section label="Library brief dry run" id="library-dry-run">
        <p>
          Before the dependency pilot, all seven harnesses generated a brief from the same
          fictional library workspace. The teammate handoff test is planned.
        </p>
        <blockquote>{HARNESS_EXPERIMENT_PROMPT}</blockquote>
      </Section>

      <Section label="Replication preview" id="replication">
        <ReplicationPreview />
      </Section>

      <Section label="Workspace-Bench-Lite task 3" id="runs">
        <Task3Results />
        <p>All seven missed the required count and summary of 43 dependencies.</p>
        <p>
          This was a task-bundle pilot using 37 files. The{" "}
          <Link to="/research/$issueId" params={{ issueId: "001" }}>
            Issue 001 source audit
          </Link>{" "}
          explains how the reports grouped the dependencies.
        </p>
      </Section>
    </>
  );
}
