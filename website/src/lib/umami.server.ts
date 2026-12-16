const trackerPath = "/analytics/script.js";
const collectPath = "/analytics/api/send";

export async function handleUmami(request: Request): Promise<Response | undefined> {
  const { pathname } = new URL(request.url);
  if (pathname !== trackerPath && pathname !== collectPath) return;
  const upstream = process.env["HLT_UMAMI_ORIGIN"];
  if (!upstream) return new Response(null, { status: 404 });

  const script = pathname === trackerPath;
  if (request.method !== (script ? "GET" : "POST")) {
    return new Response(null, { status: 405 });
  }

  const headers = new Headers();
  let body: Uint8Array<ArrayBuffer> | undefined;
  if (!script) {
    const origin = request.headers.get("origin");
    if (origin && origin !== "https://harnessingtheloop.com")
      return new Response(null, { status: 403 });
    if (
      request.headers.get("content-type")?.split(";")[0] !== "application/json" ||
      !request.body
    ) {
      return new Response(null, { status: 400 });
    }
    const reader = request.body.getReader();
    body = new Uint8Array(8192);
    let offset = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value.byteLength > body.length - offset) {
          await reader.cancel();
          return new Response(null, { status: 413 });
        }
        body.set(value, offset);
        offset += value.byteLength;
      }
    } catch {
      return new Response(null, { status: 400 });
    } finally {
      reader.releaseLock();
    }
    body = body.subarray(0, offset);
    for (const name of ["content-type", "user-agent", "x-forwarded-for", "umami-cache"]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
  }

  try {
    const response = await fetch(new URL(script ? "/script.js" : "/api/send", upstream), {
      method: request.method,
      headers,
      ...(body && { body }),
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(6000)]),
    });
    const output = new Headers({
      "cache-control": response.ok && script ? "public, max-age=3600" : "no-store",
    });
    const type = response.headers.get("content-type");
    if (type) output.set("content-type", type);
    return new Response(response.body, { status: response.status, headers: output });
  } catch {
    return new Response(null, { status: 502 });
  }
}
