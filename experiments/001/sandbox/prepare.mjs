import { cp, mkdir, readFile, rm } from "node:fs/promises";
import { join } from "node:path";

const blueprint = "synthesize-design-interviews";
const required = [
  "prompt.md",
  "interviews.md",
  "decision-log.md",
  `skills/${blueprint}/SKILL.md`,
];

export async function prepare(allowedHarnesses, inputRoot, workRoot, benchmark = false) {
  const input = join(inputRoot, "inputs");
  const request = JSON.parse(await readFile(join(inputRoot, "request.json"), "utf8"));
  const harnesses = request?.harnesses;
  if (
    !Array.isArray(harnesses) ||
    harnesses.length === 0 ||
    harnesses.some((id) => typeof id !== "string" || !/^[a-z][a-z0-9-]{0,47}$/.test(id)) ||
    new Set(harnesses).size !== harnesses.length ||
    harnesses.some((id) => !allowedHarnesses.has(id))
  ) {
    throw new Error("Select a nonempty list of unique, supported harness identifiers.");
  }

  for (const file of benchmark ? ["prompt.md"] : required) {
    await readFile(join(input, file));
  }

  const root = join(workRoot, "comparison");
  await mkdir(root);
  const attempts = [];
  try {
    for (const [index, harness] of harnesses.entries()) {
      const attempt = join(root, String(index + 1));
      await mkdir(attempt);
      await cp(input, join(attempt, "workspace"), { recursive: true, verbatimSymlinks: true });
      await mkdir(join(attempt, "home"));
      await mkdir(join(attempt, "workspace", "output"));
      attempts.push({ harness, attempt });
    }
  } catch (error) {
    await rm(root, { force: true, recursive: true });
    throw error;
  }
  return attempts;
}
