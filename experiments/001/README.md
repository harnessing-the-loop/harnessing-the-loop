# Experiment 001 sandbox image

The Dockerfile packages seven pinned CLIs on a shared Debian runtime. The npm lockfile covers OpenCode, Pi, OpenClaw, Codex CLI, and Claude Code. The Dockerfile verifies Goose's release archive and uses the Hermes Agent source release and its Python lockfile.

| Harness | Version |
| --- | --- |
| OpenCode | 2.5.1 |
| Goose | 1.63.0 |
| Pi | 0.73.1 |
| Hermes Agent | 1.0.4 |
| OpenClaw | 2026.12.12 |
| Codex CLI | 0.178.0 |
| Claude Code | 2.1.348 |

The image build checks the seven version commands with networking disabled. At run time, the entrypoint runs the offline smoke adapters by default. With proxy configuration it launches the selected real harnesses and emits JSON events. Live provider validation, grading, and VPS job dispatch are pending.

## Inputs at run time

| Input | Supplied by |
| --- | --- |
| Sandbox image digest and target platform | The published experiment version |
| Prompt, blueprint, interview notes, and decision log | The published fixture bundle, mounted read-only at `/experiment/inputs` |
| Selected harness IDs | The reader’s checkbox selection, serialized to `/experiment/request.json` |
| Harness executable versions, provider, model, and budgets | Harness versions are pinned in the image. Select the comparison provider, model, and budget when creating the proxy. |
| Provider API key | The reader. The trusted proxy holds it outside the image and workspace. The container receives only the comparison token. |

The VPS design uses one disposable container per comparison. The preparation script creates one workspace, home directory, and output directory per selection under `/work/comparison`. These directories provide a fresh starting state. The outer container provides the boundary between readers. An executor that needs enforced separation from other harnesses inside the comparison will require isolation at the process or filesystem level.

The experiment controller should validate selected IDs against its configured adapters, set CPU and memory limits and a deadline, and control model-provider access. Mount only the published fixture and request. Keep credentials and the container runtime socket outside the comparison container.

## Build and smoke-test without a model

From the repository root:

```sh
docker build -t harnessing-the-loop/experiment-001-sandbox:dev experiments/001/sandbox
docker run --rm --network none --read-only --cap-drop ALL \
  --security-opt no-new-privileges \
  --tmpfs /work:rw,uid=1000,gid=1000,mode=0700 \
  --mount "type=bind,src=$PWD/experiments/001/inputs,dst=/experiment/inputs,readonly" \
  --mount "type=bind,src=$PWD/experiments/001/request.example.json,dst=/experiment/request.json,readonly" \
  harnessing-the-loop/experiment-001-sandbox:dev
```

Expect a failed attempt followed by a completed attempt and its smoke artifact. The container exits with status 1 because the example deliberately includes a failure. The smoke adapters use fixture data and make no model requests. The local tag identifies a development build. Publish and pin the finished image’s registry digest when the experiment configuration is ready.

## Local credential proxy

`proxy/server.mjs` exposes a per-comparison HTTP server. The trusted caller supplies the pinned provider origin, model, and provider key. It receives a random token for the comparison container and should call `revoke()` when the comparison ends. The proxy accepts Chat Completions, Responses, and Messages requests, replaces the comparison token with the upstream credential, and streams the response. It bounds request count, request size, and lifetime. A provider for a strict comparison must serve the pinned model through each API format the selected harnesses need.

In the container, set `EXPERIMENT_PROXY_ORIGIN`, `EXPERIMENT_PROXY_TOKEN`, and `EXPERIMENT_MODEL` to enable the real harness adapters. The request JSON can then select `opencode`, `goose`, `pi`, `hermes`, `openclaw`, `codex`, and `claude-code`. Each adapter uses its existing CLI and receives only the comparison token. The production proxy belongs outside the container. A hosted job controller and network rules limiting the container to its proxy endpoint are pending.

The local smoke test puts a proxy and a synthetic upstream on the container’s loopback interface. The mock intentionally returns a model error after recording the route and checking credentials. A passing harness check demonstrates that a real CLI request reached the mock with the substituted credential and pinned model. Task completion and live model compatibility require separate runs.

```sh
node --test experiments/001/proxy/server.test.mjs
docker run --rm --network none --read-only --tmpfs /tmp:rw,mode=1777 \
  --mount "type=bind,src=$PWD/experiments/001,dst=/experiment,readonly" \
  --entrypoint node harnessing-the-loop/experiment-001-sandbox:dev \
  /experiment/proxy/smoke.mjs
```

### Anthropic test configuration

Use `https://api.anthropic.com` as the upstream origin and `claude-opus-5-5` as the pinned model. A local proxy probe verified model access and completed one native Messages request to Opus 5.5. Anthropic also documents Chat Completions compatibility. Validate the individual harnesses on that path before including them in the comparison. Codex requires Responses, which Anthropic's direct endpoint does not implement.

[Anthropic model IDs](https://platform.claude.com/docs/en/models/overview) · [Anthropic's OpenAI SDK compatibility](https://platform.claude.com/docs/en/cli-sdks-libraries/libraries/openai-sdk)

To reproduce the local Opus 5.5 comparison on Docker Desktop, pass the key on standard input. For example, in zsh:

```sh
read -rs 'anthropic_key?Anthropic API key: '
printf '%s\n' "$anthropic_key" | node experiments/001/proxy/local-comparison.mjs
unset anthropic_key
```

The script uses the locally tagged image with the current runner source mounted read-only. It runs one comparison container with a fresh workspace for each harness. It caps the comparison at ten model requests per selected harness in aggregate and caps generation at 4,096 tokens per request. It saves outcomes, briefs, timings, and upstream HTTP statuses in `results/`. The default comparison preserves the original six-harness lineup. Pass `codex` to run a separate bridged follow-up.

### Codex follow-up

The local comparison script enables an opt-in Responses-to-Messages bridge when Codex is selected. It forwards conversation history and the experiment's command tools to Anthropic, then returns Responses events after the upstream Messages response finishes. The bridge supports the text and command round trip used by this task. Other Responses capabilities require separate validation.

Codex's internal Linux sandbox could not create a nested namespace on this Docker Desktop host. The local Codex follow-up used the read-only outer comparison container as its execution boundary. Run the synthetic tool-call test with the container network disabled:

```sh
docker run --rm --network none --read-only --cap-drop ALL \
  --security-opt no-new-privileges --tmpfs /tmp:rw,mode=1777 \
  --mount "type=bind,src=$PWD/experiments/001,dst=/experiment,readonly" \
  --entrypoint node harnessing-the-loop/experiment-001-sandbox:dev \
  /experiment/proxy/codex-bridge-smoke.mjs
```
