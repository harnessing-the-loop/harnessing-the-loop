import { createHash, randomUUID } from "node:crypto";
import { link, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const endpoint = "/api/newsletter";
const maxRequestBytes = 2048;

function json(body: object, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

async function parseSignup(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return new URLSearchParams(body + decoder.decode());
      bytes += value.byteLength;
      if (bytes > maxRequestBytes) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export async function handleNewsletter(request: Request): Promise<Response | undefined> {
  if (new URL(request.url).pathname !== endpoint) return;
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const directory = process.env["HLT_NEWSLETTER_DIRECTORY"];
  if (!directory) return json({ error: "Email signup is temporarily unavailable." }, 503);
  const origin = process.env["HLT_STAGING_ORIGIN"] ?? "https://harnessingtheloop.com";
  if (
    request.headers.get("origin") !== origin ||
    request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded"
  ) {
    return json({ error: "Use the site’s signup form." }, 403);
  }

  try {
    const form = await parseSignup(request);
    if (form?.get("website")) return json({ subscribed: true });
    const email = form?.get("email")?.trim().toLowerCase();
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: "Enter a valid email address." }, 400);
    }
    const key = createHash("sha256").update(email).digest("hex");
    const temporary = join(directory, `.${randomUUID()}.tmp`);
    try {
      await writeFile(
        temporary,
        JSON.stringify({
          email,
          subscribedAt: new Date().toISOString(),
        }) + "\n",
        { mode: 0o600, flag: "wx" },
      );
      await link(temporary, join(directory, key + ".json")).catch(
        (error: NodeJS.ErrnoException) => {
          if (error.code !== "EEXIST") throw error;
        },
      );
    } finally {
      await rm(temporary, { force: true });
    }
    return json({ subscribed: true });
  } catch {
    return json({ error: "Email signup is temporarily unavailable. Please try again." }, 503);
  }
}
