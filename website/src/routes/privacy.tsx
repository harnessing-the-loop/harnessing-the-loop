import { createFileRoute } from "@tanstack/react-router";
import { PageHead, Section } from "@/components/site/page-head";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () =>
    seo("Privacy", "How Harnessing the Loop handles sign-in, comments, and experiment runs."),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <>
      <PageHead
        meta={<span>Harnessing the Loop</span>}
        title="Privacy"
        lede="How Harnessing the Loop handles sign-in, comments, and experiment runs."
      />
      <Section label="Site analytics" id="analytics">
        <p>
          We use self-hosted Umami to count pageviews and visits. We exclude URL query strings and
          fragments from analytics and do not send sign-in identifiers or email addresses.
        </p>
      </Section>
      <Section label="Google sign-in" id="sign-in">
        <p>
          We request Google’s basic sign-in identifier to start a session and limit repeat comment
          submissions. The site uses a session cookie to keep you signed in. Your Google account
          details do not appear in the comments.
        </p>
      </Section>
      <Section label="Email newsletter" id="newsletter">
        <p>
          If you sign up by email, we keep your address and signup date to send future issues. We do
          not display subscriber addresses. For removal requests, use the support address shown on
          the Google consent screen.
        </p>
      </Section>
      <Section label="Comments" id="comments">
        <p>
          Comment text and posting dates are public and remain available after you sign out. For
          privacy or removal requests, use the support address shown on the Google consent screen.
        </p>
      </Section>
      <Section label="Experiment runs" id="runs">
        <p>
          Live runs send your Anthropic API key to our runner, which uses it to call Anthropic. We
          do not save the key with your results. The browser keeps completed reports and rubric
          verdicts in the tab’s session storage so you can return to them while signed in.
        </p>
      </Section>
    </>
  );
}
