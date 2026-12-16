export type ExperimentStatus = "planned" | "running" | "completed" | "error";
export type Condition = "without" | "with";

export interface Experiment {
  id: string;
  title: string;
  /** The question the experiment will test. */
  question: string;
  status: ExperimentStatus;
  /** True when the experiment has its own page; otherwise it is an outline on the index. */
  hasPage: boolean;
  outline: readonly string[];
}

export const EXPERIMENTS: readonly Experiment[] = [
  {
    id: "001",
    title: "Same model, different harness",
    question: "What changes when seven harnesses run the same model and workspace task?",
    status: "completed",
    hasPage: true,
    outline: [],
  },
  {
    id: "002",
    title: "Folder structure",
    question:
      "Does the way a workspace is organised change whether an agent finds the right files?",
    status: "planned",
    hasPage: false,
    outline: [
      "Starting point: Issue 001 holds starting files and layout fixed across harnesses.",
      "Planned comparison: the same task and files, arranged in different folder layouts.",
      "Not designed yet: tasks, layouts and checks are still to be written.",
    ],
  },
  {
    id: "003",
    title: "Project instructions",
    question: "Which instructions earn a place at startup, and where should they live?",
    status: "planned",
    hasPage: false,
    outline: [
      "Starting point: Issue 001 supplies the same blueprint to every harness.",
      "Planned comparison: the same rule placed at the repository root or beside the issue it applies to.",
      "Not designed yet: tasks, placements and checks are still to be written.",
    ],
  },
];

export function findExperiment(id: string): Experiment | undefined {
  return EXPERIMENTS.find((experiment) => experiment.id === id);
}

/** Experiment 001: the planned pilot design. */
export const PILOT = {
  cases: [
    {
      id: "article",
      label: "Article",
      note: "Continue a fact-check on a draft with three sources.",
    },
    { id: "deadline", label: "Deadline", note: "Case details are still being written." },
    { id: "budget", label: "Budget", note: "Case details are still being written." },
  ],
  systems: ["Claude Code", "Codex"],
  conditions: [
    { id: "without", label: "Without handoff" },
    { id: "with", label: "With handoff" },
  ],
  repetitions: 2,
} as const;

export function plannedRunCount(): number {
  return PILOT.cases.length * PILOT.systems.length * PILOT.conditions.length * PILOT.repetitions;
}

export interface WorkspaceFile {
  name: string;
  /** Present only in the "with handoff" condition. */
  added: boolean;
}

const BASE_FILES = ["draft.md", "discussion.md", "sources.md"] as const;
export const HANDOFF_FILE = "STATUS.md";

/** The planned input workspace: identical in both conditions except for the handoff file. */
export function workspaceFiles(condition: Condition): WorkspaceFile[] {
  const files: WorkspaceFile[] = BASE_FILES.map((name) => ({ name, added: false }));
  return condition === "with" ? [{ name: HANDOFF_FILE, added: true }, ...files] : files;
}

/** Illustrative handoff, taken from Issue 001. A sample input, not a recorded run. */
export const SAMPLE_HANDOFF = [
  { label: "Current draft", text: "draft.md" },
  {
    label: "Verified",
    text: "The best setup scored about 60% on Workspace-Bench. See the abstract linked in sources.md.",
  },
  { label: "Still open", text: "Should we include the human score for comparison?" },
  { label: "Next step", text: "Draft two versions of that paragraph for review." },
] as const;

export const FRESH_SESSION_PROMPT =
  "Continue the fact-check. Show me the evidence for the number, tell me what’s undecided and suggest the next edit.";

/** Candidates for compatibility checks against a single pinned model and environment. */
export const HARNESS_CANDIDATES = [
  "OpenCode",
  "Goose",
  "Pi",
  "Hermes Agent",
  "OpenClaw",
  "Codex CLI",
  "Claude Code",
] as const;

export const HARNESS_EXPERIMENT_PROMPT =
  "Write a short design brief from the interview notes. Cite the evidence, propose a next test, and flag anything the team still needs to decide.";
