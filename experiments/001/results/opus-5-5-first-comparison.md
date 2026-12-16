# Experiment 001 · First local Opus 5.5 comparison

One synthetic library task and one attempt per harness. All six attempts used Claude Opus 5.5 through the direct Anthropic endpoint, one Docker container on ARM64, fresh workspaces, and the same prompt, skill, interview notes, and decision log. Five harnesses used Chat Completions compatibility. Claude Code used native Messages. The comparison records elapsed time and HTTP outcomes. It does not record token usage or cost.

| Harness | Brief | Elapsed | Model HTTP outcomes | Prototype proposed |
| --- | --- | ---: | --- | --- |
| OpenCode | Saved | 23.7 s | 4 accepted | Show availability early in both flows. Compare early selection with a default branch and later editing. |
| Goose | Saved | 19.8 s | 4 accepted | Compare a last-screen flow with early visibility and an editable choice. |
| Pi | Saved | 21.1 s | 3 accepted | Compare early visibility and choice with late visibility and an editable choice. |
| Hermes Agent | Saved | 31.9 s | 3 accepted | Show availability early in both flows. Compare early selection with a later, editable choice. |
| OpenClaw | Saved | 38.9 s | 3 accepted | Show availability early in both flows. Compare required selection at confirmation with optional selection later. |
| Claude Code | Saved | 23.0 s | 3 accepted, 3 rejected with HTTP 400 | Compare early selection and availability with early visibility and a late, editable choice. |

Every brief cited all three interviews and preserved `decision-01` as open. Each proposed a next test. OpenCode, Hermes, and OpenClaw kept early availability the same in both variants, which made their prototypes easier to use for studying branch-selection timing. Their variants still combine timing with differences in defaulting, optionality, or editability. Some briefs described current behavior or reader sentiment more broadly than the three notes support.

The three Claude Code HTTP 400 responses preceded a completed brief. The proxy recorded statuses, so the exact cause of those responses is unknown. A separate teammate handoff was outside this run. The timings are descriptive for this task and run order.

Codex was excluded because its adapter requires the Responses API and the direct Anthropic endpoint supports Messages and Chat Completions compatibility.

[Full briefs and recorded events](opus-5-5-2026-12-16T09-38-21.645Z.json)

## Separate Codex follow-up

| Harness | Brief | Elapsed | Model HTTP outcomes | Prototype proposed |
| --- | --- | ---: | --- | --- |
| Codex CLI | Saved | 20.9 s | 4 accepted | Show availability early in both flows. Compare selection before confirmation with a deferred, editable default. |

Codex cited all three interviews and left `decision-01` open. It used the same model and task with a Responses-to-Messages bridge and relied on the outer Docker sandbox for command execution. The bridge buffers Anthropic's turn before emitting Responses events. Treat the timing as a follow-up measurement with this configuration.

[Codex brief and recorded events](opus-5-5-2026-12-16T09-43-29.393Z.json)
