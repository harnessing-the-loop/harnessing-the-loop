import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import { Arrow, Chevron } from "@/components/site/icons";
import { PageHead } from "@/components/site/page-head";
import { StatusLabel } from "@/components/site/status-label";
import { EXPERIMENTS } from "@/content/experiments";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/experiments/")({
  head: () =>
    seo(
      "Experiments",
      "Recorded pilot results, reproducible inputs, and upcoming experiments.",
    ),
  component: ExperimentsIndex,
});

function ExperimentsIndex() {
  const hash = useLocation({ select: (location) => location.hash });

  // Deep links such as /experiments#002 open the matching outline.
  useEffect(() => {
    if (!hash) return;
    const target = document.getElementById(hash);
    if (target instanceof HTMLDetailsElement) {
      target.open = true;
      target.scrollIntoView({ block: "start" });
    }
  }, [hash]);

  return (
    <>
      <PageHead
        meta={<span>Experiments · 001 — 003</span>}
        title="Experiments"
        lede="Explore the inputs, rubric, outputs, and results from our first local pilot. Upcoming experiments are marked as planned."
      />
      <ol className="rows">
        {EXPERIMENTS.map((experiment) => (
          <li key={experiment.id} className="row">
            {experiment.hasPage ? (
              <Link to="/experiments/$experimentId" params={{ experimentId: experiment.id }} className="row-link">
                <span className="meta row-num">{experiment.id}</span>
                <span className="row-main">
                  <h2 style={{ fontSize: 24, lineHeight: 1.22, letterSpacing: "-0.02em" }}>{experiment.title}</h2>
                  <p>{experiment.question}</p>
                </span>
                <span className="row-aside">
                  <StatusLabel status={experiment.status} />
                  <Arrow />
                </span>
              </Link>
            ) : (
              <details id={experiment.id}>
                <summary>
                  <span className="meta row-num">{experiment.id}</span>
                  <span className="row-main">
                    <h2 style={{ fontSize: 24, lineHeight: 1.22, letterSpacing: "-0.02em" }}>{experiment.title}</h2>
                    <p>{experiment.question}</p>
                  </span>
                  <span className="row-aside">
                    <StatusLabel status={experiment.status} />
                    <Chevron />
                  </span>
                </summary>
                <div className="row-outline body">
                  <p className="meta muted" style={{ marginBottom: 12 }}>
                    Outline
                  </p>
                  <ul>
                    {experiment.outline.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              </details>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
