<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Design tokens are the owner's hex values in the `:root` block at the end of `src/styles.css`; they deliberately override the template's `--accent` and `--muted`. Why: the approved baseline was supplied as CSS and must stay recognisable. Do not use shadcn components that rely on those two tokens without checking them.
- Pages are styled with the plain classes in `src/styles.css` (`.section`, `.row`, `.grid`, `.cta`…), not ad-hoc Tailwind colour utilities. Why: one type scale and spacing scale across the site.
- The logo is `public/favicon.svg`, rendered with `<img>` through `Brand`. Never inline, redraw or restyle it. Why: the approved mark must be used unchanged.
- Editorial content is typed local data in `src/content/` (issues as Markdown imported with `?raw`, experiments as objects); routes and components read from it. Why: copy changes without touching layout, and no backend.
- Recorded runs go through `RunRecord` and the formatters in `src/lib/runs.ts`; missing values render as "Not recorded". Why: results must never be implied where none exist.
- Rule tests live in `src/test/` and run with `bunx vitest run`.
