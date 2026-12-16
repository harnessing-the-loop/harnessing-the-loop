import { Link } from "@tanstack/react-router";
import { SITE_NAME } from "@/content/site";

/** The approved HL mark, used unchanged from /favicon.svg, with the wordmark. */
export function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link to="/" className="brand" {...(onNavigate ? { onClick: onNavigate } : {})}>
      <img src="/favicon.svg" alt="" width={44} height={44} />
      <span>{SITE_NAME}</span>
    </Link>
  );
}
