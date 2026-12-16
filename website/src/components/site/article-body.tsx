import { Children, isValidElement, type ReactNode } from "react";
import Markdown from "react-markdown";
import { Task3Results } from "@/components/site/task-3-results";
import { JudgeFigure, SetupFigure } from "@/components/site/experiment-figures";

function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) => {
      if (typeof child === "string" || typeof child === "number") return String(child);
      if (isValidElement<{ children?: ReactNode }>(child)) return textOf(child.props.children);
      return "";
    })
    .join("");
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Renders the supplied issue text as written, with section headings that link to themselves. */
export function ArticleBody({ markdown }: { markdown: string }) {
  return (
    <div className="prose">
      {markdown.split(/<!-- issue-figure:(setup|judge|results) -->/).map((part, index) => {
        if (index % 2 === 1) {
          if (part === "results") return <Task3Results key={index} />;
          if (part === "setup") return <SetupFigure key={index} />;
          return <JudgeFigure key={index} />;
        }
        return (
          <Markdown
            key={index}
            components={{
              h2: ({ children }) => {
                const id = slugify(textOf(children));
                return (
                  <h2 id={id}>
                    <a href={`#${id}`}>{children}</a>
                  </h2>
                );
              },
              h3: ({ children }) => {
                const id = slugify(textOf(children));
                return (
                  <h3 id={id}>
                    <a href={`#${id}`}>{children}</a>
                  </h3>
                );
              },
              a: ({ href, children }) => (
                <a href={href} rel="noopener">
                  {children}
                </a>
              ),
              pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
            }}
          >
            {part}
          </Markdown>
        );
      })}
    </div>
  );
}
