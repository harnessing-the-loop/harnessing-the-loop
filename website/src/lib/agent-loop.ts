/** Geometry of FIG. 01: 64 ellipses in viewBox -270 -220 540 440. */
export const ORBIT_COUNT = 64;
export const ORBIT_SECONDS = 4;

export interface Orbit {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotate: number;
}

const round = (value: number) => Math.round(value * 1000) / 1000 + 0;

export const ORBITS: readonly Orbit[] = Array.from({ length: ORBIT_COUNT }, (_, j) => {
  const a = (j * Math.PI) / 32;
  return {
    cx: round(150 * Math.cos(a)),
    cy: round(116 * Math.sin(a)),
    rx: round(83 + 20 * Math.sin(3 * a)),
    ry: 45,
    rotate: j * 5.625 + 40,
  };
});

/** Position of the replayed point after a fraction (0–1) of one orbit. */
export function orbitPoint(progress: number): { x: number; y: number } {
  const a = progress * Math.PI * 2 - Math.PI / 2;
  return { x: round(150 * Math.cos(a)), y: round(116 * Math.sin(a)) };
}
