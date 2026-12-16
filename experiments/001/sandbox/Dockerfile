FROM node:24-bookworm-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8 AS node-tools
WORKDIR /opt/harnesses
# Install OpenCode, Pi, OpenClaw, Codex CLI, and Claude Code from the npm lockfile.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM python:3.14-slim-bookworm@sha256:b295aff0442bf828c71e01c8e6f4eab2076635fd84acc31099132efda6baffb7
ARG TARGETARCH
ARG HERMES_COMMIT=3158e0779add50282a6fa69e16e4eb2a26a9a623

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl git libstdc++6 ripgrep \
 && rm -rf /var/lib/apt/lists/*

COPY --from=node-tools /usr/local/bin/ /usr/local/bin/
COPY --from=node-tools /usr/local/lib/node_modules/ /usr/local/lib/node_modules/
COPY --from=node-tools /opt/harnesses/node_modules/ /opt/harnesses/node_modules/

# Goose v1.63.0 release archives, verified by architecture.
RUN set -eu; \
    case "$TARGETARCH" in \
      amd64) arch=x86_64; digest=802eb4904901987f5e1729dcc71af9c40be4f4adc42c26d17b8f2551cb7d80f6 ;; \
      arm64) arch=aarch64; digest=57a07d3ab07b18437fa2f85ad3a92157976564b6492f1e22bafcd494fa33bd77 ;; \
      *) echo "Unsupported sandbox architecture: $TARGETARCH" >&2; exit 1 ;; \
    esac; \
    curl -fsSL "https://github.com/aaif-goose/goose/releases/download/v1.63.0/goose-$arch-unknown-linux-musl.tar.gz" -o /tmp/goose.tar.gz; \
    echo "$digest  /tmp/goose.tar.gz" | sha256sum -c -; \
    mkdir /tmp/goose-release; \
    tar -xzf /tmp/goose.tar.gz -C /tmp/goose-release; \
    install -m 0755 "$(find /tmp/goose-release -type f -name goose)" /usr/local/bin/goose; \
    rm -rf /tmp/goose.tar.gz /tmp/goose-release

# Hermes Agent v1.0.4, using the release's Python lockfile.
RUN git init /opt/hermes \
 && git -C /opt/hermes remote add origin https://github.com/NousResearch/hermes-agent.git \
 && git -C /opt/hermes fetch --depth 1 origin "$HERMES_COMMIT" \
 && git -C /opt/hermes checkout --detach FETCH_HEAD \
 && python -m pip install --no-cache-dir uv==0.13.16 \
 && uv sync --project /opt/hermes --frozen --no-dev --no-install-project --no-cache \
 && printf '%s\n' '#!/bin/sh' 'export PYTHONPATH=/opt/hermes' 'exec /opt/hermes/.venv/bin/python -m hermes_cli.main "$@"' > /usr/local/bin/hermes \
 && chmod 0755 /usr/local/bin/hermes

ENV HOME=/home/runner \
    PATH=/opt/harnesses/node_modules/.bin:/opt/hermes/.venv/bin:$PATH
RUN useradd --uid 1000 --create-home --shell /bin/sh runner \
 && mkdir -m 0755 /opt/harnessing
COPY --chmod=0444 prepare.mjs run.mjs smoke.mjs adapters.mjs /opt/harnessing/
USER runner
WORKDIR /work
RUN --network=none opencode --version \
 && goose --version \
 && pi --version \
 && hermes --version \
 && openclaw --version \
 && codex --version \
 && claude --version
ENTRYPOINT ["node", "/opt/harnessing/run.mjs"]
