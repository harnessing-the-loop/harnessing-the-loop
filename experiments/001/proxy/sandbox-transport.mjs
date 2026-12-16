import { chmod } from "node:fs/promises";
import { once } from "node:events";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const containerSocket = "/tmp/harness-model.sock";
const containerRelay = "/tmp/harness-model-relay.mjs";

/** Keep hosted containers offline while still allowing their token-scoped model calls. */
export async function startSandboxTransport(server, directory) {
  if (process.env.HLT_OFFLINE_SANDBOX !== "1") {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    return { origin: `http://host.docker.internal:${server.address().port}`, dockerArgs: [], command: [] };
  }

  const socket = join(directory, "model.sock");
  server.listen(socket);
  await once(server, "listening");
  await chmod(socket, 0o666);
  return {
    origin: "http://127.0.0.1:23456",
    dockerArgs: [
      "--network", "none", "--memory", "768m", "--cpus", "1", "--pids-limit", "128",
      "--mount", `type=bind,src=${socket},dst=${containerSocket},readonly`,
      "--mount", `type=bind,src=${fileURLToPath(new URL("./sandbox-relay.mjs", import.meta.url))},dst=${containerRelay},readonly`,
    ],
    command: [containerRelay, containerSocket],
  };
}
