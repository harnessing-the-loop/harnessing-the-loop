import { spawn } from "node:child_process";
import { once } from "node:events";
import { createConnection, createServer } from "node:net";

const [socket, command, ...args] = process.argv.slice(2);
const relay = createServer((client) => {
  const upstream = createConnection(socket);
  client.on("error", () => upstream.destroy());
  upstream.on("error", () => client.destroy());
  client.on("close", () => upstream.destroy());
  upstream.on("close", () => client.destroy());
  client.pipe(upstream).pipe(client);
});
relay.listen(23456, "127.0.0.1");
await once(relay, "listening");

const child = spawn(command, args, { stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
const [code] = await once(child, "close");
process.exit(code ?? 1);
