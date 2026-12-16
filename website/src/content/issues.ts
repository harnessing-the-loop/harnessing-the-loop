import issue001 from "./issue-001.md?raw";

export interface IssueSource {
  label: string;
  url: string;
}

export interface Issue {
  id: string;
  /** Publication state shown beside the issue, e.g. "Draft". */
  state: string;
  title: string;
  standfirst: string;
  /** Markdown body without the label line and the title. */
  body: string;
  sources: IssueSource[];
  experimentId: string;
}

/** Every distinct link in the text, in reading order, labelled with its first link text. */
export function extractSources(markdown: string): IssueSource[] {
  const seen = new Set<string>();
  const sources: IssueSource[] = [];
  for (const match of markdown.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)) {
    const label = match[1];
    const url = match[2];
    if (!label || !url || seen.has(url)) continue;
    seen.add(url);
    sources.push({ label, url });
  }
  return sources;
}

export function parseIssue(id: string, experimentId: string, markdown: string): Issue {
  const lines = markdown.trim().split("\n");
  const labelIndex = lines.findIndex((line) => line.startsWith("**") && line.includes("Issue"));
  const titleIndex = lines.findIndex((line) => line.startsWith("# "));
  const standfirstIndex = lines.findIndex((line, index) => index > titleIndex && /^\*[^*].*\*$/.test(line.trim()));
  const label = (lines[labelIndex] ?? "").replaceAll("*", "");
  const state = label.split("·").at(-1)?.trim() ?? "";
  const title = (lines[titleIndex] ?? "").replace(/^#\s+/, "");
  const standfirst = (lines[standfirstIndex] ?? "").trim().replace(/^\*|\*$/g, "");
  const body = lines
    .filter((_, index) => index !== labelIndex && index !== titleIndex && index !== standfirstIndex)
    .join("\n")
    .trim();
  return { id, state, title, standfirst, body, sources: extractSources(body), experimentId };
}

export const ISSUES: readonly Issue[] = [parseIssue("001", "001", issue001)];

export function findIssue(id: string): Issue | undefined {
  return ISSUES.find((issue) => issue.id === id);
}
