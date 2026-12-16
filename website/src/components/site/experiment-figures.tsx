export function ExperimentFlow() {
  return (
    <figure className="experiment-figure" id="experiment-flow">
      <figcaption>
        <strong>From prompt to verdict</strong>
      </figcaption>
      <img
        className="experiment-flow-art"
        src="/figures/issue-001-flow.webp"
        width={1536}
        height={1024}
        alt=""
        loading="lazy"
      />
      <ol className="experiment-flow">
        <li className="experiment-flow-stage">
          <h4>Each of the seven harnesses</h4>
          <p>Starts in a fresh workspace from the same Docker image.</p>
          <ul>
            <li>Same task prompt</li>
            <li>Same 37 input files</li>
            <li>Claude Opus 5.5</li>
          </ul>
          <a href="#experiment-inputs">Inspect inputs</a>
        </li>
        <li className="experiment-flow-handoff">
          <span className="experiment-flow-arrow" aria-hidden="true" />
          <a href="#experiment-outputs">Markdown report</a>
          <small>One per harness</small>
        </li>
        <li className="experiment-flow-stage experiment-flow-judge">
          <h4>Separate judge container</h4>
          <p>Claude Code with Claude Sonnet 5.5 scores each report.</p>
          <ul>
            <li>Submitted report</li>
            <li>Original 37 input files</li>
            <li>
              <strong>Judge only</strong> · 21 rubric checks
            </li>
          </ul>
          <a href="#experiment-rubric">Read rubric</a>
        </li>
      </ol>
    </figure>
  );
}
