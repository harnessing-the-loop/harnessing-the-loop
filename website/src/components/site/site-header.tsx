import { Link } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState } from "react";
import { GITHUB_URL, NAV_ITEMS } from "@/content/site";
import { Brand } from "./brand";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="site-header">
      <div className="wrap">
        <Brand onNavigate={close} />
        <button
          ref={buttonRef}
          type="button"
          className="menu-btn"
          aria-expanded={open}
          aria-controls={navId}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Close" : "Menu"}
        </button>
        <nav id={navId} className="site-nav" aria-label="Primary" data-open={open}>
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <Link to={item.to} activeProps={{ "aria-current": "page" }} onClick={close}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <a className="nav-ext" href={GITHUB_URL} rel="noopener">
            GitHub ↗
          </a>
        </nav>
      </div>
    </header>
  );
}
