import { GITHUB_URL, HUGGING_FACE_URL, SITE_DESCRIPTION } from "@/content/site";
import { Brand } from "./brand";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <Brand />
        <ul>
          <li>
            <a href={GITHUB_URL} rel="noopener">
              GitHub ↗
            </a>
          </li>
          <li>
            <a href={HUGGING_FACE_URL} rel="noopener">
              Hugging Face ↗
            </a>
          </li>
        </ul>
        <p>{SITE_DESCRIPTION}</p>
      </div>
    </footer>
  );
}
