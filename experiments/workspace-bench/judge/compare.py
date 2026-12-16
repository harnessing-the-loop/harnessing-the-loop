"""Render published rubric verdicts side by side from one or more local judge batches."""
import argparse
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("batches", nargs="+", type=Path)
    args = parser.parse_args()
    batches = [json.loads(path.read_text(encoding="utf-8")) for path in args.batches]
    assert len({(batch["task"], batch["judgeModel"]) for batch in batches}) == 1
    results = [item for batch in batches for item in batch["results"]]
    harnesses = [item["harness"] for item in results]
    assert len(set(harnesses)) == len(harnesses)
    reference = results[0]["checks"]
    for result in results:
        assert [c["rubric"] for c in result["checks"]] == [c["rubric"] for c in reference]

    def row(cells):
        print("| " + " | ".join(str(cell).replace("|", "\\|").replace("\n", " ") for cell in cells) + " |")

    print(f'# Workspace-Bench-Lite task {batches[0]["task"]} · rubric comparison\n')
    print(f'Judge model: `{batches[0]["judgeModel"]}`. U means unverified.\n')
    row(["Check", *harnesses])
    row(["---"] * (len(harnesses) + 1))
    row(["Passed", *(sum(c["verdict"] == "pass" for c in r["checks"]) for r in results)])
    row(["Failed", *(sum(c["verdict"] == "fail" for c in r["checks"]) for r in results)])
    row(["Unverified", *(sum(c["verdict"] == "unverified" for c in r["checks"]) for r in results)])
    marker = {"pass": "Pass", "fail": "Fail", "unverified": "U"}
    for index, check in enumerate(reference):
        row([f'{index + 1}. {check["rubric"]}', *(marker[r["checks"][index]["verdict"]] for r in results)])


if __name__ == "__main__":
    main()
