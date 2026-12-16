import { createFileRoute, Link } from "@tanstack/react-router";
import { Arrow } from "@/components/site/icons";
import { PageHead } from "@/components/site/page-head";
import { ISSUES } from "@/content/issues";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/research/")({
  head: () => seo("Research", "Issues of Harnessing the Loop. Read Issue 001 and explore the recorded pilot."),
  component: ResearchIndex,
});

function ResearchIndex() {
  return (
    <>
      <PageHead
        meta={<span>Research · {ISSUES.length} issue</span>}
        title="Research"
        lede="Read the story behind each experiment, from the question that started it to what the results changed."
      />
      <ol className="rows">
        {ISSUES.map((issue) => (
          <li key={issue.id} className="row">
            <Link to="/research/$issueId" params={{ issueId: issue.id }} className="row-link">
              <span className="meta row-num">Issue {issue.id}</span>
              <span className="row-main">
                <h2 style={{ fontSize: 24, lineHeight: 1.22, letterSpacing: "-0.02em" }}>{issue.title}</h2>
                <p>{issue.standfirst}</p>
              </span>
              <span className="row-aside">
                <span className="tag">{issue.state}</span>
                <Arrow />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}
