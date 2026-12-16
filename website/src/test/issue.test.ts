import { describe, expect, it } from "vitest";
import { findIssue } from "@/content/issues";

describe("issue 001", () => {
  const issue = findIssue("001");

  it("keeps the harness study title, standfirst and published label", () => {
    expect(issue?.title).toBe("Same model, different harness");
    expect(issue?.standfirst).toBe(
      "Seven harnesses missed the same benchmark check. I opened the source files to see what they’d missed.",
    );
    expect(issue?.state).toBe("Published");
  });

  it("lists each linked primary source once", () => {
    expect(issue?.sources.map((source) => source.url)).toEqual([
      "https://arxiv.org/html/2605.03596v4#S5",
      "https://huggingface.co/datasets/Workspace-Bench/Workspace-Bench-Lite/tree/60b08b1cc2e8054afbc3ca2160d37876b4f0765c/task_lite_clean_en/3",
      "https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk",
      "https://github.com/OpenDataBox/Workspace-Bench/tree/96cff9c883c2cac51ba96ddfa333b4f7acb307e3#quick-start",
      "https://arxiv.org/abs/2610.04433v2",
    ]);
  });
});
