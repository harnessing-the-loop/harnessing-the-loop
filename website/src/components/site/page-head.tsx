import type { ReactNode } from "react";

export function PageHead({
  meta,
  title,
  lede,
  back,
}: {
  meta: ReactNode;
  title: string;
  lede?: string;
  back?: ReactNode;
}) {
  return (
    <header className="page-head">
      {back}
      <div className="meta meta-line">{meta}</div>
      <h1>{title}</h1>
      {lede ? <p className="lede">{lede}</p> : null}
    </header>
  );
}

/** A flat section: small uppercase label on the left, content on the right. */
export function Section({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <section className="section grid" aria-labelledby={id}>
      <h2 id={id} className="meta muted col-label">
        {label}
      </h2>
      <div className="body col-body">{children}</div>
    </section>
  );
}
