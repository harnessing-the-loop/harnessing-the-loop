import type { ExperimentStatus } from "@/content/experiments";

const STATUS: Record<ExperimentStatus, { symbol: string; word: string }> = {
  planned: { symbol: "○", word: "Planned" },
  running: { symbol: "◷", word: "Running" },
  completed: { symbol: "✓", word: "Completed" },
  error: { symbol: "×", word: "Error" },
};

/** Status is always a word with its symbol, never colour or symbol alone. */
export function StatusLabel({ status }: { status: ExperimentStatus }) {
  const { symbol, word } = STATUS[status];
  return (
    <span className="status" data-status={status}>
      <span aria-hidden="true">{symbol}</span>
      {word}
    </span>
  );
}
