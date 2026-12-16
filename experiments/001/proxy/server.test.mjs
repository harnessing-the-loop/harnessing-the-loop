import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { createComparisonProxy } from "./server.mjs";

test("forwards a stream with the upstream key and enforces the comparison budget", async () => {
  const mockKey = "test-key";
  const forwarded = [];
  const upstream = createServer((req, res) => {
    forwarded.push({ authorization: req.headers.authorization, path: req.url });
    req.resume();
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.write("data: first\n\n");
    res.end("data: second\n\n");
  });
  upstream.listen(0, "127.0.0.1");
  await once(upstream, "listening");
  const proxy = createComparisonProxy({
    upstream: `http://127.0.0.1:${upstream.address().port}`, apiKey: mockKey,
    model: "fixed", maxRequests: 1, allowLocalHttp: true,
  });
  proxy.server.listen(0, "127.0.0.1");
  await once(proxy.server, "listening");

  try {
    function request(token, model, route = "responses") {
      return fetch(`http://127.0.0.1:${proxy.server.address().port}/v1/${route}`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ model }),
      });
    }
    assert.equal((await request("wrong", "fixed")).status, 401);
    assert.equal((await request(proxy.token, "different")).status, 403);
    assert.equal((await request(proxy.token, "fixed", "unknown")).status, 404);
    const ok = await request(proxy.token, "fixed");
    assert.equal(ok.headers.get("content-type"), "text/event-stream");
    assert.equal(await ok.text(), "data: first\n\ndata: second\n\n");
    assert.equal((await request(proxy.token, "fixed")).status, 429);
    assert.deepEqual(forwarded, [{ authorization: "Bearer test-key", path: "/v1/responses" }]);
    proxy.revoke();
    assert.equal((await request(proxy.token, "fixed")).status, 410);
  } finally {
    proxy.server.closeAllConnections();
    upstream.closeAllConnections();
    proxy.server.close();
    upstream.close();
  }
});
