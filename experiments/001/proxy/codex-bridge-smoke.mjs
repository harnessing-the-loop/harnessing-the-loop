import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { once } from "node:events";
import { cp, mkdir, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { invocation } from "../sandbox/adapters.mjs";
import { createComparisonProxy } from "./server.mjs";

const model = "claude-opus-5-5";
const mockKey = "synthetic-anthropic-key";
const sent = [];
const mock = createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  sent.push({ path: req.url, authenticated: req.headers["x-api-key"] === mockKey, body });
  const first = sent.length === 1;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({
    id: "msg_local", type: "message", role: "assistant", model,
    content: first ? [{ type: "tool_use", id: "toolu_local", name: "exec_command",
      input: { cmd: "printf codex_bridge_result" } }] : [{ type: "text", text: "Bridge verified." }],
    stop_reason: first ? "tool_use" : "end_turn", usage: { input_tokens: 10, output_tokens: 10 },
  }));
});
mock.listen(0, "127.0.0.1");
await once(mock, "listening");
const proxy = createComparisonProxy({
  upstream: `http://127.0.0.1:${mock.address().port}`, apiKey: mockKey, model,
  allowLocalHttp: true, bridgeAnthropicResponses: true, maxRequests: 2,
});
proxy.server.listen(0, "127.0.0.1");
await once(proxy.server, "listening");

const dir = await mkdtemp(join(tmpdir(), "codex-bridge-"));
try {
  const cwd = join(dir, "workspace");
  const home = join(dir, "home");
  await cp(new URL("../inputs/", import.meta.url), cwd, { recursive: true });
  await mkdir(home);
  const [command, args, env] = await invocation("codex", {
    cwd, home, proxyOrigin: `http://127.0.0.1:${proxy.server.address().port}`,
    token: proxy.token, model, useOuterSandbox: true,
  });
  const child = promisify(execFile)(command, args, { cwd, env, timeout: 25_000, killSignal: "SIGKILL" });
  child.child.stdin.end();
  const result = await child;
  assert.equal(sent.length, 2);
  assert(sent.every(req => req.path === "/v1/messages" && req.authenticated && req.body.model === model));
  assert(sent[0].body.tools.some(tool => tool.name === "exec_command"));
  const blocks = sent[1].body.messages.flatMap(message => message.content);
  assert(blocks.some(block => block.type === "tool_use" && block.id === "toolu_local"));
  assert(blocks.some(block => block.type === "tool_result" &&
    block.tool_use_id === "toolu_local" && block.content.includes("codex_bridge_result")), JSON.stringify(blocks.filter(block => block.type === "tool_result")));
  assert.match(result.stdout, /Bridge verified/);
  console.log("Codex completed a Responses → Messages → command → Messages round trip.");
} finally {
  proxy.server.closeAllConnections();
  mock.closeAllConnections();
  proxy.server.close();
  mock.close();
  await rm(dir, { recursive: true, force: true });
}
