import { useEffect, useState, type FormEvent } from "react";

const endpoint = "/api/hosted-experiment/comments";
type Comment = { id: string; text: string; createdAt: string };
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });

export function IssueComments() {
  const [comments, setComments] = useState<Comment[]>();
  const [signedIn, setSignedIn] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [posted, setPosted] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Comments are unavailable in this preview.");
        const result = await response.json();
        setComments(result.comments);
        setSignedIn(result.signedIn);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Comments are unavailable in this preview.");
      });
    return () => controller.abort();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError("");
    setPosted(false);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: text,
      });
      const result = await response.json();
      if (response.status === 401) setSignedIn(false);
      if (!response.ok) throw new Error(result.error);
      setComments((previous) => [...(previous ?? []), result.comment]);
      setText("");
      setPosted(true);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "The comment could not be posted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="issue-comments">
      {comments && (
        <>
          {comments.length ? (
            <ol>
              {comments.map((comment) => (
                <li key={comment.id}>
                  <time className="meta muted" dateTime={comment.createdAt}>
                    {dateFormat.format(new Date(comment.createdAt))}
                  </time>
                  <p>{comment.text}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="muted">No comments yet.</p>
          )}
          {signedIn ? (
            <form onSubmit={submit}>
              <label htmlFor="issue-comment">Your comment</label>
              <textarea
                id="issue-comment"
                rows={4}
                maxLength={2000}
                value={text}
                onChange={(event) => setText(event.currentTarget.value)}
              />
              <p className="muted">
                <small>Comments are public. Your Google account details stay private.</small>
              </p>
              <button type="submit" className="cta primary" disabled={!text.trim() || busy}>
                {busy ? "Posting…" : "Post comment"}
              </button>
            </form>
          ) : (
            <a className="cta" href="/api/hosted-experiment/google?from=comments">
              Sign in with Google to comment
            </a>
          )}
        </>
      )}
      {posted && <p role="status">Comment posted.</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
