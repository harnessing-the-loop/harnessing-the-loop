import { createFileRoute, Link } from "@tanstack/react-router";
import { AgentLoopFigure } from "@/components/site/agent-loop-figure";
import { FollowNewsletter } from "@/components/site/follow-newsletter";
import { Arrow } from "@/components/site/icons";
import { StatusLabel } from "@/components/site/status-label";
import { EXPERIMENTS } from "@/content/experiments";
import { seo } from "@/lib/seo";

const LEDE =
  "We ran Opus 5.5 through seven harnesses. Every report missed the same benchmark count.";

export const Route = createFileRoute("/")({
  head: () => seo(null, LEDE),
  component: Home,
});

function Home() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div>
          <p className="meta">[ EXP_001 ] · Local pilot</p>
          <h1 id="hero-title">
            <span>Same model,</span>{" "}
            <span>
              <em>different harness</em>
            </span>
          </h1>
          <p className="hero-lede">{LEDE}</p>
          <Link to="/research/$issueId" params={{ issueId: "001" }} className="cta primary">
            Read the research <Arrow />
          </Link>
        </div>
        <AgentLoopFigure />
      </section>

      <FollowNewsletter />

      <section className="section" aria-labelledby="program-title">
        <div className="section-head meta">
          <h2 id="program-title" className="meta">
            Research program
          </h2>
          <span aria-hidden="true">001 — 003</span>
        </div>
        <ol className="rows">
          {EXPERIMENTS.map((experiment) => {
            const content = (
              <>
                <span className="meta row-num">{experiment.id}</span>
                <span className="row-main">
                  <h3>{experiment.title}</h3>
                  <p>{experiment.question}</p>
                </span>
                <span className="row-aside">
                  <StatusLabel status={experiment.status} />
                  <Arrow />
                </span>
              </>
            );
            return (
              <li key={experiment.id} className="row">
                {experiment.hasPage ? (
                  <Link
                    to="/experiments/$experimentId"
                    params={{ experimentId: experiment.id }}
                    className="row-link"
                  >
                    {content}
                  </Link>
                ) : (
                  <Link to="/experiments" hash={experiment.id} className="row-link">
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
