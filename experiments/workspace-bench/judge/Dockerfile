FROM harnessing-the-loop/experiment-001-sandbox:dev

USER root
ARG WORKSPACE_BENCH_COMMIT=96cff9c883c2cac51ba96ddfa333b4f7acb307e3
RUN git init /opt/workspace-bench \
 && git -C /opt/workspace-bench fetch --depth 1 https://github.com/OpenDataBox/Workspace-Bench.git "$WORKSPACE_BENCH_COMMIT" \
 && git -C /opt/workspace-bench checkout --detach FETCH_HEAD
RUN /usr/local/bin/python -m pip install --no-cache-dir PyYAML==6.0.3 tqdm==4.67.3 \
 && npm ci --prefix /opt/workspace-bench/evaluation --omit=dev --no-audit --no-fund
COPY align_claude_cli.py /tmp/align_claude_cli.py
RUN /usr/local/bin/python /tmp/align_claude_cli.py
USER runner
WORKDIR /work
RUN --network=none /usr/local/bin/python /opt/workspace-bench/evaluation/src/agent_as_a_judge.py --help
ENTRYPOINT ["/usr/local/bin/python", "/opt/workspace-bench/evaluation/src/agent_as_a_judge.py"]
