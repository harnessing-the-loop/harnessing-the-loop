import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const harnessIds = ["opencode", "goose", "pi", "hermes", "openclaw", "codex", "claude-code"];

export async function invocation(harness, { home, cwd, proxyOrigin, token, model, useOuterSandbox = false }) {
  const baseURL = new URL("/v1", proxyOrigin).href;
  const prompt = await readFile(join(cwd, "prompt.md"), "utf8");
  const env = {
    PATH: process.env.PATH,
    HOME: home,
    XDG_CONFIG_HOME: join(home, "config"),
    XDG_DATA_HOME: join(home, "data"),
    XDG_CACHE_HOME: join(home, "cache"),
    XDG_STATE_HOME: join(home, "state"),
    TMPDIR: join(home, "tmp"),
    EXPERIMENT_PROXY_TOKEN: token,
  };
  await mkdir(env.TMPDIR, { recursive: true });

  switch (harness) {
    case "opencode":
      await writeFile(join(cwd, "opencode.json"), JSON.stringify({
        providers: {
          experiment: {
            env: ["EXPERIMENT_PROXY_TOKEN"],
            package: "@opencode/ai/providers/openai-compatible",
            settings: { baseURL },
            models: { [model]: { modelID: model } },
          },
        },
      }));
      return ["opencode", ["run", "--standalone", "--format", "json", "--model", `experiment/${model}`, prompt], env];
    case "goose":
      Object.assign(env, { OPENAI_HOST: proxyOrigin, OPENAI_API_KEY: token });
      return ["goose", ["run", "--no-session", "--with-builtin", "developer", "--provider", "openai", "--model", model, "--instructions", "prompt.md", "--output-format", "stream-json"], env];
    case "pi": {
      const dir = join(home, "pi");
      await mkdir(dir);
      await writeFile(join(dir, "models.json"), JSON.stringify({
        providers: { experiment: { baseUrl: baseURL, api: "openai-completions",
          apiKey: token, models: [{ id: model, name: model }] } },
      }));
      env.PI_CODING_AGENT_DIR = dir;
      return ["pi", ["--offline", "--no-session", "--provider", "experiment", "--model", model, "--mode", "json", "-p", prompt], env];
    }
    case "hermes":
      Object.assign(env, { HERMES_HOME: join(home, "hermes"), OPENAI_API_KEY: token });
      return ["hermes", ["chat", "--oneshot", "--provider", "custom", "--base-url", baseURL, "--api-key", token, "--model", model, "--query-file", "prompt.md", "--format", "stream-json"], env];
    case "openclaw": {
      const config = join(home, "openclaw.json");
      await writeFile(config, JSON.stringify({
        models: { providers: { experiment: { baseUrl: baseURL, api: "openai-completions",
          apiKey: "${EXPERIMENT_PROXY_TOKEN}", models: [{ id: model, name: model }] } } },
      }));
      return ["openclaw", ["agent", "exec", "--config", config, "--cwd", cwd, "--message-file", "prompt.md", "--model", `experiment/${model}`, "--json"], env];
    }
    case "codex":
      env.CODEX_HOME = join(home, "codex");
      await mkdir(env.CODEX_HOME);
      return ["codex", ["exec", "--ephemeral", "--skip-git-repo-check", "--json",
        ...(useOuterSandbox ? ["--sandbox", "danger-full-access"] : []),
        "-c", 'model_provider="experiment"',
        "-c", 'model_providers.experiment.name="Experiment"',
        "-c", `model_providers.experiment.base_url=${JSON.stringify(baseURL)}`,
        "-c", 'model_providers.experiment.env_key="EXPERIMENT_PROXY_TOKEN"',
        "-c", 'model_providers.experiment.wire_api="responses"',
        "-c", 'model_providers.experiment.request_max_retries=0',
        "--model", model, prompt], env];
    case "claude-code":
      Object.assign(env, { ANTHROPIC_BASE_URL: proxyOrigin, ANTHROPIC_AUTH_TOKEN: token,
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" });
      return ["claude", ["--print", "--model", model, "--output-format", "json", "--allowedTools", "Read,Write,Edit,Glob,Grep", "--", prompt], env];
    default:
      throw new Error("Unsupported harness");
  }
}
