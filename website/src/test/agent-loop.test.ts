import { describe, expect, it } from "vitest";
import { ORBITS, orbitPoint } from "@/lib/agent-loop";

describe("FIG. 01 geometry", () => {
  it("draws 64 ellipses from the approved formula", () => {
    expect(ORBITS).toHaveLength(64);
    expect(ORBITS[0]).toEqual({ cx: 150, cy: 0, rx: 83, ry: 45, rotate: 40 });
    expect(ORBITS[16]).toEqual({ cx: 0, cy: 116, rx: 63, ry: 45, rotate: 130 });
  });

  it("returns the replayed point to where it started after one orbit", () => {
    expect(orbitPoint(1)).toEqual(orbitPoint(0));
  });
});
