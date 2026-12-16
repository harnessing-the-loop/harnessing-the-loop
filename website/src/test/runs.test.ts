import { describe, expect, it } from "vitest";
import { formatCost, formatDuration, formatScore } from "@/lib/runs";

describe("run details", () => {
  it("shows missing values as Not recorded", () => {
    expect(formatScore({})).toBe("Not recorded");
    expect(formatDuration(undefined)).toBe("Not recorded");
    expect(formatCost(undefined)).toBe("Not recorded");
  });

  it("shows cost with its currency", () => {
    expect(formatCost({ amount: 1.5, currency: "USD" })).toBe("USD 1.50");
  });

  it("shows score and duration with units", () => {
    expect(formatScore({ checksPassed: 3, checksTotal: 4 })).toBe("3 of 4 checks");
    expect(formatDuration(95)).toBe("1 min 35 s");
  });
});
