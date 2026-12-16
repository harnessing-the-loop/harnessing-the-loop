import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const mode = process.argv[2];
if (mode === "fail") {
  process.exitCode = 1;
} else {
  const prompt = await readFile("prompt.md", "utf8");
  const home = await readdir(process.env.HOME);
  const output = await readdir(process.env.EXPERIMENT_OUTPUT);
  if (!prompt.trim() || home.length || output.length) {
    throw new Error("Expected a prompt and empty attempt directories.");
  }
  await writeFile(
    join(process.env.EXPERIMENT_OUTPUT, "brief.md"),
    "# Offline smoke artifact\n\nThis fixture verifies artifact collection.\n",
    { flag: "wx" },
  );
}
