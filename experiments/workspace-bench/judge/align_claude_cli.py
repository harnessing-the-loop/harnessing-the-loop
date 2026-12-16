"""Use the sandbox's pinned Claude Code binary with the upstream judge SDK."""
from pathlib import Path

path = Path("/opt/workspace-bench/evaluation/baselines/ClaudeCode.js")
source = path.read_text()
old = "return path.join(here, '../../evaluation/node_modules/@anthropic-ai/claude-agent-sdk/cli.js');"
if source.count(old) != 1:
    raise RuntimeError("The pinned upstream Claude Code path changed")
source = source.replace(old, "return '/opt/harnesses/node_modules/.bin/claude';")
old = "        includePartialMessages: true,"
if source.count(old) != 1:
    raise RuntimeError("The pinned upstream Claude SDK options changed")
path.write_text(source.replace(old, old + "\n        stderr: (line) => process.stderr.write(line),"))
