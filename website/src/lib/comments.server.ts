import { appendFile, readFile } from "node:fs/promises";

const maxLength = 2000;
const maxFileSize = 2_000_000;
const recentPosts = new Map<string, number>();
type Comment = { id: string; text: string; createdAt: string };
const json = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

async function readComment(request: Request): Promise<string | undefined> {
  if (request.headers.get("content-type")?.split(";")[0] !== "text/plain" || !request.body) return;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let length = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 8000) {
        await reader.cancel();
        return;
      }
      text += decoder.decode(value, { stream: true });
    }
    text = (text + decoder.decode()).trim();
    return text && text.length <= maxLength ? text : undefined;
  } finally {
    reader.releaseLock();
  }
}

export async function handleComments(request: Request, origin: string, subject?: string) {
  const file = process.env["HLT_COMMENTS_FILE"];
  if (!file) return json({ error: "Comments are unavailable in this preview." }, 503);
  try {
    if (request.method === "GET") {
      const contents = await readFile(file, "utf8").catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return "";
        throw error;
      });
      const comments = contents
        .trim()
        .split("\n")
        .filter(Boolean)
        .slice(-100)
        .map((line) => JSON.parse(line) as Comment);
      return json({ comments, signedIn: !!subject });
    }
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
    if (request.headers.get("origin") !== origin)
      return json({ error: "Post from the article." }, 403);
    if (!subject) return json({ error: "Sign in with Google to post a comment." }, 401);
    const text = await readComment(request);
    if (!text) return json({ error: "Enter a comment of 1 to 2,000 characters." }, 400);
    if (/\bsk-ant-[\w-]{12,}/.test(text))
      return json({ error: "Remove the API key before posting." }, 400);
    const now = Date.now();
    for (const [author, expires] of recentPosts) if (expires <= now) recentPosts.delete(author);
    if (recentPosts.has(subject))
      return json({ error: "Wait a minute before posting again." }, 429);
    recentPosts.set(subject, now + 60_000);
    try {
      const contents = await readFile(file).catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return Buffer.alloc(0);
        throw error;
      });
      if (contents.length >= maxFileSize) {
        recentPosts.delete(subject);
        return json({ error: "Comments are full." }, 503);
      }
      const comment: Comment = {
        id: crypto.randomUUID(),
        text,
        createdAt: new Date().toISOString(),
      };
      await appendFile(file, JSON.stringify(comment) + "\n", { mode: 0o600 });
      return json({ comment }, 201);
    } catch (error) {
      recentPosts.delete(subject);
      throw error;
    }
  } catch {
    return json({ error: "Comments are temporarily unavailable." }, 503);
  }
}
