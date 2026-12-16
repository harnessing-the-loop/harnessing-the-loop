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

Start the website dev server and open Issue 001’s replication block. With no runner configuration, **Replay local comparison** streams saved artifacts and verdicts for the harnesses you select.

To test local sign-in and key entry using saved outputs, start Vite on loopback with `LOCAL_EXPERIMENT_PASSWORD` set to a local test password and `LOCAL_EXPERIMENT_TEST=1`. Sign in with that password and enter a dummy key with the `sk-ant-` prefix and at least 12 letters or digits after it. This mode makes zero provider calls.

For paid local execution, start Vite on loopback with `LOCAL_EXPERIMENT_PASSWORD` set, `WORKSPACE_BENCH_TASK_DIR` pointing to the imported task, and `LOCAL_EXPERIMENT_TEST` unset. Both local Docker images must be available. Sign in, select your harnesses, and enter your Anthropic API key directly in the runner. The key is sent to the local server with the run request and passed to the executor and judge over standard input. The browser clears its input when the run starts. The stream returns only the selected harnesses’ reports and verdicts.

The password gate is for the local preview. The production build does not expose the dev endpoint.

## Hosted staging

The site uses a Google web application OAuth client with redirect URI
`https://harnessingtheloop.com/api/hosted-experiment/google/callback`. Keep the
Google Auth Platform audience in Testing while verifying the integration. Configure
`HLT_GOOGLE_CLIENT_ID` and `HLT_GOOGLE_CLIENT_SECRET` on the web server.

Run `node website/hosted-worker.ts` from the checkout on the private runner host
with Node 24, both Docker images, and the imported task directory set via
`WORKSPACE_BENCH_TASK_DIR`. The worker defaults to `127.0.0.1:41874`; set
`HLT_WORKER_HOST` only if the web server needs a separate private interface.
Set `HLT_RUNNER_URL` on the web server to that worker's internal `/run` URL and
configure the same secret `HLT_RUNNER_TOKEN` on both services. Keep this listener
off the public ingress and protect traffic between services.

The hosted worker starts the executor and judge containers with no network
interfaces beyond loopback. A mounted Unix socket connects a relay in each
container to its token-scoped model proxy on the host. The local Docker
Desktop runner continues to use its loopback host proxy by default.

The private Google staging callback is
`http://localhost:41876/api/hosted-experiment/google/callback`. In an SSH tunnel
or a local preview, set `HLT_STAGING_ORIGIN=http://localhost:41876`. Set
`HLT_STAGING_FIXTURE=1` only with a fixture worker that returns saved results.
The web service keeps OAuth state and sessions in-process, so use a single
replica for staging. A restart expires existing sessions. Use a disposable
staging account to verify Google login and sign-out, then run two harnesses
with a fresh test key and verify the reports and verdicts are scoped to that
selection.

On-site Issue 001 comments use the same Google sign-in. Set
`HLT_COMMENTS_FILE` to an absolute file path in an existing writable directory
on persistent storage for the Node web service. Back up the file with the
site's data. Comment text and timestamps are public. The service does not
publish commenters' Google account details.

## Production deployment

On the VPS, the private systemd runner serves its HTTP API over a host-only
Unix socket. Set `HLT_WORKER_SOCKET` on the worker and mount its socket directory
read-only into the web pod. Set `HLT_RUNNER_SOCKET` in the pod to the socket
path it sees, and provide `HLT_RUNNER_TOKEN` to both services. The worker
connects to each sandbox using a separate per-run Unix socket.

Mount the persistent comments directory into the web pod and set
`HLT_COMMENTS_FILE` inside that mount. Keep one web replica while Google sign-in
state and posting limits are held in memory. Confirm the article and privacy
page load, Google redirects back to the public domain, the comment form opens
for a signed-in reader, and the runner reports ready before making a paid test.

Email signup requires `HLT_NEWSLETTER_DIRECTORY` to point to a private, writable
directory on persistent storage. The production web pod mounts the directory
from the VPS. Each normalized address has one private JSON record with its
signup date. The signup endpoint accepts addresses for future issues and has
no email-sending integration.
