"""Phase 7: Dated SHA-256 Reproducibility Snapshot (Non-Destructive)."""
from __future__ import annotations

import hashlib
import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = Path(__file__).resolve().parent

ARTIFACTS = [
    "eval/experiment_config.yaml",
    "eval/phase9_manifest.json",
    "eval/phase10_checkpoint.json",
    "eval/phase10_common_evaluation.json",
    "eval/phase10_full_benchmark_results.json",
    "eval/phase10_llm_call_log.jsonl",
    "eval/statistical_results.json",
    "eval/yang_corpus/ground_truth/ground-truth.csv",
    "eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb",
    "pipelineguardian/llm_config.py",
]


def sha256(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> None:
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT).decode().strip()
    hashes = {rel: sha256(ROOT / rel) for rel in ARTIFACTS}
    snapshot = {
        "snapshot_date": "2026-12-03",
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "git_commit": commit,
        "original_experiment_status": "UNFROZEN (preserved historically; not retroactively frozen)",
        "artifact_sha256": hashes,
    }
    out_path = OUT_DIR / "phase10_snapshot_2026-12-03.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(snapshot, f, indent=2)
    print(f"Wrote {out_path.name} for commit {commit[:7]} ({len(hashes)} artifacts hashed)")


if __name__ == "__main__":
    main()
