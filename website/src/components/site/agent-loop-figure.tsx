import { useEffect, useRef, useState } from "react";
import { ORBIT_SECONDS, ORBITS, orbitPoint } from "@/lib/agent-loop";

/** FIG. 01: 64 unfilled ellipses. A single point travels one orbit only when Replay is pressed. */
export function AgentLoopFigure() {
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState("");
  const dot = useRef<SVGCircleElement>(null);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / (ORBIT_SECONDS * 1000), 1);
      const point = orbitPoint(progress);
      dot.current?.setAttribute("cx", String(point.x));
      dot.current?.setAttribute("cy", String(point.y));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const replay = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setNote("Motion is reduced on this device, so the figure stays still.");
      return;
    }
    setNote("");
    setPlaying(true);
  };

  const startPoint = orbitPoint(0);

  return (
    <figure className="figure" data-state={playing ? "playing" : "idle"}>
      <div className="figure-art">
        <svg
          viewBox="-270 -220 540 440"
          role="img"
          aria-label="Sixty-four lime ellipses arranged in a ring, forming a loop with an open centre"
        >
          <g fill="none" stroke="var(--accent)" strokeWidth="1" opacity="0.79">
            {ORBITS.map((orbit, index) => (
              <ellipse
                key={index}
                cx={orbit.cx}
                cy={orbit.cy}
                rx={orbit.rx}
                ry={orbit.ry}
                transform={`rotate(${orbit.rotate} ${orbit.cx} ${orbit.cy})`}
              />
            ))}
          </g>
          <path d="M-10 0h20M0-10v20" fill="none" stroke="var(--ink)" strokeWidth="1" />
          {playing ? <circle ref={dot} cx={startPoint.x} cy={startPoint.y} r="6" fill="var(--ink)" /> : null}
        </svg>
      </div>
      <figcaption>
        <p className="meta">FIG. 01 / Agent loop</p>
        <button type="button" onClick={replay} disabled={playing} aria-label="Replay: move one point around the loop once">
          Replay
        </button>
        <p className="figure-note muted" role="status">
          {note}
        </p>
      </figcaption>
    </figure>
  );
}
