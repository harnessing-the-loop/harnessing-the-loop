import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SITE_DESCRIPTION, SITE_NAME } from "@/content/site";

function NotFoundComponent() {
  useEffect(() => {
    document.title = `Page not found — ${SITE_NAME}`;
  }, []);
  return (
    <section className="notfound">
      <p className="meta muted">Error 404 · Page not found</p>
      <h1>This page isn’t part of the publication</h1>
      <p>
        The address may be mistyped, or the page may have moved. Issue 001 and the three planned
        experiments are all reachable from the homepage.
      </p>
      <Link to="/" className="cta primary">
        Return home
      </Link>
    </section>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <section className="notfound">
      <p className="meta muted">Something went wrong</p>
      <h1>This page didn’t load</h1>
      <p>Something went wrong on our end. You can try again or head back home.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        <button
          type="button"
          className="primary"
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          Try again
        </button>
        <a href="/" className="cta">
          Return home
        </a>
      </div>
    </section>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: SITE_NAME },
      { name: "description", content: SITE_DESCRIPTION },
      { name: "theme-color", content: "#101312" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:title", content: SITE_NAME },
      { property: "og:description", content: SITE_DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    if (location.hostname !== "harnessingtheloop.com" || document.getElementById("hlt-umami"))
      return;
    const script = document.createElement("script");
    script.id = "hlt-umami";
    script.src = "/analytics/script.js";
    script.dataset["websiteId"] = "e7736929-83a8-4c0f-9dc4-40ba771b45d7";
    script.dataset["hostUrl"] = `${location.origin}/analytics`;
    script.dataset["domains"] = "harnessingtheloop.com";
    script.dataset["excludeSearch"] = "true";
    script.dataset["excludeHash"] = "true";
    script.dataset["doNotTrack"] = "true";
    document.head.append(script);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <SiteHeader />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <main id="content" tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
    </QueryClientProvider>
  );
}
