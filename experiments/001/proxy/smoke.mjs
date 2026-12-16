import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { cp, mkdir, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { harnessIds, invocation } from "../sandbox/adapters.mjs";
import { createComparisonProxy } from "./server.mjs";

const exec = promisify(execFile);
const model = "comparison-smoke";
const mockKey = "synthetic-provider-key";
const received = [];
const proxyPaths = [];
const mock = createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  received.push({
    path: req.url,
    authenticated: req.headers.authorization === `Bearer ${mockKey}` || req.headers["x-api-key"] === mockKey,
    model: body.model,
  });
  res.writeHead(400, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: { message: "Synthetic refusal" } }));
});
mock.listen(0, "127.0.0.1");
await once(mock, "listening");
const proxy = createComparisonProxy({
  upstream: `http://127.0.0.1:${mock.address().port}`, apiKey: mockKey, model, allowLocalHttp: true,
});
proxy.server.prependListener("request", (req) => proxyPaths.push(req.url?.split("?")[0]));
proxy.server.listen(0, "127.0.0.1");
await once(proxy.server, "listening");
const proxyOrigin = `http://127.0.0.1:${proxy.server.address().port}`;
const token = proxy.token;
const scratch = await mkdtemp(join(tmpdir(), "harness-proxy-"));
const selected = process.argv.slice(2);
let passed = true;
try {
  function request(path, key, requestedModel) {
    return fetch(proxyOrigin + path, { method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ model: requestedModel }),
    });
  }
  assert.equal((await request("/v1/responses", "wrong", model)).status, 401);
  assert.equal((await request("/v1/responses", token, "wrong")).status, 403);
  assert.equal((await request("/v1/anything", token, model)).status, 404);
  assert.equal(received.length, 0);

  for (const id of selected.length ? selected : harnessIds) {
    const cwd = join(scratch, id);
    const home = join(cwd, ".test-home");
    await cp(new URL("../inputs/", import.meta.url), cwd, { recursive: true });
    await mkdir(home);
    const [command, args, env] = await invocation(id, { home, cwd, proxyOrigin, token, model });
    const before = received.length;
    const beforeProxy = proxyPaths.length;
    let diagnostic = "";
    try {
      const child = exec(command, args, { cwd, env, timeout: 30_000, killSignal: "SIGKILL" });
      child.child.stdin.end();
      const result = await child;
      diagnostic = [result.stderr, result.stdout].filter(Boolean).join(" ").replaceAll(token, "[token]").slice(0, 1000);
    } catch (error) {
      diagnostic = [error.stderr, error.stdout].filter(Boolean).join(" ").replaceAll(token, "[token]").slice(0, 1000);
    }
    const calls = received.slice(before);
    const ok = calls.length > 0 && calls.every((call) => call.authenticated && call.model === model);
    passed &&= ok;
    console.log(JSON.stringify({ harness: id, reachedMock: ok, paths: calls.map((call) => call.path),
      ...(ok ? {} : { diagnostic, proxyPaths: proxyPaths.slice(beforeProxy) }) }));
  }
  proxy.revoke();
  assert.equal((await request("/v1/responses", token, model)).status, 410);
  if (!passed) process.exitCode = 1;
} finally {
  proxy.server.closeAllConnections();
  mock.closeAllConnections();
  proxy.server.close();
  mock.close();
  await rm(scratch, { recursive: true, force: true });
}
