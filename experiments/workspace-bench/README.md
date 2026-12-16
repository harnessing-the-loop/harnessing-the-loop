# Workspace-Bench-Lite replication

Start with English Lite task **3**, a dependency deduplication task with 37 supplied files and 21 published rubric entries. The original task asks the agent to read the project files, identify unique libraries and frameworks, and write a Markdown report named `project_dependency_deduplication_list.md`.

## Preflight

```sh
python3 experiments/workspace-bench/prepare_task.py /tmp/harnessing-workspace-bench-task-3
```

The importer fetches only the pinned task's listed inputs and records their SHA-256 hashes. The output has a workspace, an unchanged task prompt, a provenance manifest, and the original metadata with rubrics. Give agents a fresh copy of the workspace and pass the prompt through the adapter. Keep the provenance and rubric files on the evaluation side. Supply no library brief skill. Preserve the benchmark output path.

This bundle lacks the full persona workspace and its distractor files. Report the first run as a **task-bundle pilot**. For a full-workspace replication, use the official English workspace archive and runner configuration. Run the official judge against the published rubrics and retain the evidence needed for process checks. Keep unavailable trace measurements explicit. The metadata includes 2 basic, 15 outcome, and 4 process entries. Checking that the file exists only verifies completion.

| Component | Pin |
| --- | --- |
| Lite tasks | Hugging Face revision `60b08b1cc2e8054afbc3ca2160d37876b4f0765c` |
| English workspace archive | Hugging Face revision `e245d63bfa20cfdb708cd8e78145ffb087155857` |
| Official runner and judge | Git commit `96cff9c883c2cac51ba96ddfa333b4f7acb307e3` |

Record the model, harness versions, configuration, file layout, container limits, and judge version. Running Opus 5.5 through our seven harnesses would extend the paper's comparison. Reproducing a reported table row would also require its model and harness configuration.

[Official evaluation instructions](https://github.com/OpenDataBox/Workspace-Bench/tree/96cff9c883c2cac51ba96ddfa333b4f7acb307e3#quick-start) · [Lite dataset revision](https://huggingface.co/datasets/Workspace-Bench/Workspace-Bench-Lite/tree/60b08b1cc2e8054afbc3ca2160d37876b4f0765c) · [Workspace archive revision](https://huggingface.co/datasets/Workspace-Bench/Workspace-Bench-Workspaces/tree/e245d63bfa20cfdb708cd8e78145ffb087155857)

## Judge image and local evaluation

Build the [judge container](judge/Dockerfile) after the experiment sandbox image is present locally.

```sh
docker build -t harnessing-the-loop/workspace-bench-judge:dev experiments/workspace-bench/judge
```

The judge image adds the pinned official Workspace-Bench grader and its locked Claude Agent SDK dependencies. The judge runner uses Claude Sonnet 5.5 and accepts the Anthropic key on standard input, through the same local proxy used by the executor. Mounts keep the source files and each submitted report read-only. The judge receives the published rubric and writes verdicts to a separate results file. Failed executor attempts without a collected report are marked unverified by the judge wrapper.

The task-bundle pilot does not collect comparable tool traces. Task 3's four rubric entries labeled process refer to contents of the report. The judge can inspect these contents and compare them to the task inputs. Those verdicts do not establish which files the executor opened.

For the local task 3 run, the official grader used its pinned prompt, rubric validator, and output format. The judge image adapts the upstream SDK launcher to use the sandbox's pinned Claude Code binary. Candidate filenames are staged at the root of the judge's output view, with the original submitted paths retained in the execution record.

Show one batch as a Markdown rubric matrix:

```sh
python3 experiments/workspace-bench/judge/compare.py path/to/judged-results.json
```

The Codex follow-up uses the local Responses bridge. It omits Anthropic thinking blocks from replay because Codex reconstructs message history and the native signed blocks were rejected when replayed with a changed prefix. Treat that protocol difference as part of the local setup.

## Local website progress

Start the website dev server and open Issue 001's replication block. With no model credentials configured, **Replay local comparison** streams saved artifacts and verdicts so the interface can be tested without provider calls.

For paid local execution, start the dev server bound to `127.0.0.1` with `WORKSPACE_BENCH_TASK_DIR` pointing to the imported task and `ANTHROPIC_API_KEY` set in the server process. Both local Docker images must be available. The block shows **Run local comparison** in this mode. The server starts one comparison, streams each executor report when collected, and queues each available report for the official judge. The API key stays in the server and model proxy processes. The production build does not expose the dev endpoint.
