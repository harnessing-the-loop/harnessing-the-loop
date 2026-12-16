# Harnessing the Loop

An independent publication about how AI agents work with files, tools, and instructions.

## Start here

- [Research · Issue 001, “Same model, different harness”](website/src/content/issue-001.md)
- [Experiments · Workspace-Bench-Lite task 3 setup and reproduction](experiments/workspace-bench/README.md)
- [Results · Scores and rubric verdicts for all seven harnesses](experiments/workspace-bench/results/task-3-side-by-side.md)
- [Source audit · How we reconstructed the 43 entries](experiments/workspace-bench/results/task-3-source-audit.md)
- [Sandbox and local model proxy · Library brief dry run](experiments/001/README.md)

Issue 001 reports one graded dependency inventory per harness. The planned 24-run handoff study is separate.

## Preview the site locally

With [Bun](https://bun.sh/) installed:

```sh
cd website
bun install --frozen-lockfile
bun run dev
```

Open the URL Vite prints. The site has research articles, charts, inputs, and rubric evidence. In the local preview, the experiment block can replay the saved verdicts without credentials. See the [experiment guide](experiments/workspace-bench/README.md#local-website-progress) to run a fresh comparison.

```sh
bun run test
bun run build
```
