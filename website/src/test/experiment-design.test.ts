import { describe, expect, it } from "vitest";
import { HANDOFF_FILE, plannedRunCount, workspaceFiles } from "@/content/experiments";

describe("experiment 001 planned design", () => {
  it("plans 3 cases × 2 systems × 2 conditions × 2 repetitions = 24 runs", () => {
    expect(plannedRunCount()).toBe(24);
  });

  it("has draft.md, discussion.md and sources.md without a handoff", () => {
    expect(workspaceFiles("without").map((file) => file.name)).toEqual(["draft.md", "discussion.md", "sources.md"]);
  });

  it("adds only STATUS.md to an otherwise identical tree with a handoff", () => {
    const without = workspaceFiles("without").map((file) => file.name);
    const withHandoff = workspaceFiles("with");
    expect(withHandoff.filter((file) => file.added).map((file) => file.name)).toEqual([HANDOFF_FILE]);
    expect(withHandoff.filter((file) => !file.added).map((file) => file.name)).toEqual(without);
  });
});
