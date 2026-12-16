export function Arrow({ className = "arrow" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d="M4 20 20 4M9 4h11v11" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function Chevron() {
  return (
    <svg viewBox="0 0 24 24" className="chev" aria-hidden="true" focusable="false">
      <path d="m4 8 8 8 8-8" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
