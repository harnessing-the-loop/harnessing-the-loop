import { useId, useState, type FormEvent } from "react";
import { LINKEDIN_NEWSLETTER_URL } from "@/content/site";

export function FollowNewsletter() {
  const inputId = useId();
  const statusId = useId();
  const [busy, setBusy] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState("");

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        body: new URLSearchParams({
          email: String(data.get("email") ?? ""),
          website: String(data.get("website") ?? ""),
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.subscribed) {
        throw new Error(result.error ?? "Could not save your signup.");
      }
      form.reset();
      setSubscribed(true);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not save your signup.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section newsletter-follow" id="follow" aria-labelledby="follow-title">
      <h2 id="follow-title">Follow Harnessing the Loop</h2>
      <p>Get future issues by email or subscribe to the newsletter on LinkedIn.</p>
      <form className="newsletter-form" onSubmit={subscribe} aria-describedby={statusId}>
        <label htmlFor={inputId}>Email address</label>
        <div className="newsletter-actions">
          <input
            id={inputId}
            type="email"
            name="email"
            autoComplete="email"
            maxLength={254}
            required
            disabled={busy || subscribed}
          />
          <div hidden aria-hidden="true">
            <label>
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <button type="submit" className="cta primary" disabled={busy || subscribed}>
            {busy ? "Signing up…" : subscribed ? "Signed up" : "Sign up by email"}
          </button>
        </div>
        <div id={statusId} aria-live="polite">
          {subscribed && <p role="status">You’re signed up for future issues.</p>}
          {error && <p role="alert">{error}</p>}
        </div>
      </form>
      <p>
        <a className="cta" href={LINKEDIN_NEWSLETTER_URL}>
          Subscribe on LinkedIn ↗
        </a>
      </p>
    </section>
  );
}
