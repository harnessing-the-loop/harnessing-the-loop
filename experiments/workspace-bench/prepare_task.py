"""Stage the pinned public task bundle for the local Workspace-Bench-Lite pilot."""
import argparse
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from urllib.parse import quote
from urllib.request import urlopen

REVISION = "60b08b1cc2e8054afbc3ca2160d37876b4f0765c"
DATASET = "Workspace-Bench/Workspace-Bench-Lite"
TASK = 3
BASE = f"https://huggingface.co/datasets/{DATASET}/resolve/{REVISION}/task_lite_clean_en/{TASK}/"
MAX_FILE_BYTES = 4 * 1024 * 1024


def fetch(path):
    with urlopen(BASE + quote(path), timeout=20) as response:
        payload = response.read(MAX_FILE_BYTES + 1)
    if len(payload) > MAX_FILE_BYTES:
        raise ValueError(f"Too large for this pilot: {path}")
    return payload


def prepare(destination):
    metadata_bytes = fetch("metadata.json")
    metadata = json.loads(metadata_bytes)
    if metadata["absolute_id"] != TASK or metadata["language"] != "en":
        raise ValueError("Unexpected task metadata")
    files = metadata["data_manifest"]
    names = set()
    for entry in files:
        name, relative = entry["filename"], PurePosixPath(entry["stored_relpath"])
        if (name in {"", ".", "..", "prompt.md"} or Path(name).name != name or name in names
                or len(relative.parts) != 2 or relative.parts[0] != "data"):
            raise ValueError("Unexpected or duplicate file path in the task manifest")
        names.add(name)

    destination.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=destination.parent) as temp:
        stage = Path(temp) / "staged"
        stage.mkdir()
        workspace = stage / "workspace"
        workspace.mkdir()

        def download(entry):
            data = fetch(entry["stored_relpath"])
            (workspace / entry["filename"]).write_bytes(data)
            return entry["filename"], hashlib.sha256(data).hexdigest()

        with ThreadPoolExecutor(max_workers=8) as pool:
            hashes = dict(pool.map(download, files))
        (stage / "prompt.md").write_text(metadata["task"] + "\n", encoding="utf-8")
        (stage / "rubrics.json").write_bytes(metadata_bytes)
        manifest = {
            "dataset": DATASET,
            "revision": REVISION,
            "task": TASK,
            "scope": "task-bundle-only",
            "expected_outputs": metadata["output_files"],
            "files_sha256": hashes,
            "metadata_sha256": hashlib.sha256(metadata_bytes).hexdigest(),
        }
        (stage / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        if destination.exists():
            raise FileExistsError(destination)
        stage.rename(destination)
    return len(hashes), len(metadata["rubrics"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    options = parser.parse_args()
    file_count, rubric_count = prepare(options.destination)
    print(f"Task {TASK}: {file_count} workspace files, {rubric_count} rubric entries.")
