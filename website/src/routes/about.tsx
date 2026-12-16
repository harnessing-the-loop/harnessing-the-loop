import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHead, Section } from "@/components/site/page-head";
import { GITHUB_URL, HUGGING_FACE_URL, SITE_DESCRIPTION } from "@/content/site";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => seo("About", SITE_DESCRIPTION),
  component: About,
});

function About() {
  return (
    <>
      <PageHead
        meta={<span>About</span>}
        title="An independent publication on agent engineering"
        lede="Harnessing the Loop is an independent publication for builders studying agent engineering through research and reproducible experiments."
      />

      <Section label="What we publish" id="publish">
        <p>
          Each issue starts from a practical question about building with AI agents, reads the relevant research, and
          turns it into an experiment that other people can repeat. Plans are labelled as plans, and results are
          reported only once runs have been recorded.
        </p>
        <p>
          Start with <Link to="/research/$issueId" params={{ issueId: "001" }}>Issue 001</Link> or see the{" "}
          <Link to="/experiments">experiments and results</Link>.
        </p>
      </Section>

      <Section label="Where to find the work" id="links">
        <ul>
          <li>
            <a href={GITHUB_URL} rel="noopener">
              GitHub repository · Articles, site source, and experiment code
            </a>
          </li>
          <li>
            <a href={HUGGING_FACE_URL} rel="noopener">
              Hugging Face: huggingface.co/harnessing-the-loop
            </a>
          </li>
        </ul>
      </Section>
    </>
  );
}
