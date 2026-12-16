import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { IssueComments } from "@/components/site/issue-comments";
import { ArticleBody } from "@/components/site/article-body";
import { FollowNewsletter } from "@/components/site/follow-newsletter";
import { Arrow } from "@/components/site/icons";
import { ReplicationPreview } from "@/components/site/replication-preview";
import { PageHead, Section } from "@/components/site/page-head";
import { findExperiment } from "@/content/experiments";
import { findIssue } from "@/content/issues";
import { SITE_NAME } from "@/content/site";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/research/$issueId")({
  beforeLoad: ({ params }) => {
    if (!findIssue(params.issueId)) throw notFound();
  },
  head: ({ params }) => {
    const issue = findIssue(params.issueId);
    return issue
      ? seo(`Issue ${issue.id} (${issue.state}): ${issue.title}`, issue.standfirst, "article")
      : seo("Issue not found", "This issue does not exist.");
  },
  component: IssuePage,
});

function IssuePage() {
  const { issueId } = Route.useParams();
  const issue = findIssue(issueId);
  if (!issue) return null;
  const experiment = findExperiment(issue.experimentId);

  return (
    <article>
      <PageHead
        back={
          <Link to="/research" className="back">
            ← All research
          </Link>
        }
        meta={
          <>
            <span>
              {SITE_NAME} · Issue {issue.id}
            </span>
            <span className="tag">{issue.state}</span>
          </>
        }
        title={issue.title}
        lede={issue.standfirst}
      />

      {issue.id === "001" && (
        <figure className="issue-cover">
          <img
            src="/figures/issue-001-cover.webp"
            width={1536}
            height={1024}
            fetchPriority="high"
            alt="A stack of files and one processor sit beside seven report-making stations and a separate inspection bench."
          />
          <figcaption>
            Seven harnesses received the same task prompt, 37 files and Claude Opus 5.5. A separate
            Claude Sonnet 5.5 judge scored each report against 21 checks.
          </figcaption>
        </figure>
      )}

      <ArticleBody markdown={issue.body} />

      <FollowNewsletter />

      <Section label="Comments" id="issue-comments">
        <p>Share how you’d score this task or what you’d change about the experiment.</p>
        <IssueComments />
      </Section>

      {experiment ? (
        <Section label="Replicate this experiment" id="issue-experiment">
          <ReplicationPreview />
          <Link
            to="/experiments/$experimentId"
            params={{ experimentId: experiment.id }}
            hash="runs"
            className="cta"
          >
            View published results for all seven harnesses <Arrow />
          </Link>
        </Section>
      ) : null}

      <section className="section" aria-labelledby="issue-sources">
        <h2 id="issue-sources" className="meta muted">
          Sources
        </h2>
        <ol className="sources">
          {issue.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} rel="noopener">
                {source.label}
              </a>
              <small>{source.url}</small>
            </li>
          ))}
        </ol>
      </section>

      <p>
        <Link to="/research" className="back">
          ← Back to all research
        </Link>
      </p>
    </article>
  );
}
