import type { Condition } from "@/content/experiments";

export const NOT_RECORDED = "Not recorded";

/** One recorded run. Every measurement is optional: a missing value is shown as "Not recorded". */
export interface RunRecord {
  id: string;
  system: string;
  caseId: string;
  condition: Condition;
  repetition: number;
  evidenceUrl?: string;
  /** Checks passed, out of `checksTotal`. */
  checksPassed?: number;
  checksTotal?: number;
  durationSeconds?: number;
  cost?: { amount: number; currency: string };
}

export function formatScore(run: Pick<RunRecord, "checksPassed" | "checksTotal">): string {
  if (run.checksPassed === undefined || run.checksTotal === undefined) return NOT_RECORDED;
  return `${run.checksPassed} of ${run.checksTotal} checks`;
}

export function formatDuration(seconds: number | undefined): string {
  if (seconds === undefined) return NOT_RECORDED;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  return minutes > 0 ? `${minutes} min ${rest} s` : `${rest} s`;
}

export function formatCost(cost: RunRecord["cost"]): string {
  if (!cost) return NOT_RECORDED;
  return `${cost.currency} ${cost.amount.toFixed(2)}`;
}
