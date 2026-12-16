function Diagram({
  title,
  id,
  src,
  alt,
  width,
  height,
}: {
  title: string;
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
}) {
  return (
    <figure id={id} className="experiment-figure">
      <figcaption>
        <strong>{title}</strong>
      </figcaption>
      <a
        className="experiment-figure-image"
        href={src}
        target="_blank"
        rel="noopener"
        aria-label={`Open full-size PNG: ${title}`}
      >
        <img src={src} width={width} height={height} alt={alt} loading="lazy" />
      </a>
    </figure>
  );
}

export function SetupFigure() {
  return (
    <Diagram
      title="Same inputs, seven harnesses"
      id="experiment-setup-figure"
      src="/figures/issue-001-setup.png"
      width={1605}
      height={850}
      alt="Claude Opus 5.5, the task 3 prompt, 37 input files, and the same container image feed seven harnesses. Each starts in a fresh workspace and produces one Markdown report."
    />
  );
}

export function JudgeFigure() {
  return (
    <Diagram
      title="From report to rubric verdict"
      id="experiment-judge-figure"
      src="/figures/issue-001-judge.png"
      width={1680}
      height={632}
      alt="The report, 21 rubric checks, and original files go to a separate Sonnet 5.5 judge container. The verdicts, report, and source files inform a manual audit that reconstructs 43 entries."
    />
  );
}
