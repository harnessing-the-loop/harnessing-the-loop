import { SITE_NAME } from "@/content/site";

/** Route head metadata with a unique document title. Pass no page for the homepage. */
export function seo(page: string | null, description: string, type: "website" | "article" = "website") {
  const title = page ? `${page} — ${SITE_NAME}` : SITE_NAME;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
