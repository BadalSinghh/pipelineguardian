"""
ingest_real_world.py — Ingestion and ground-truth template generator for real-world notebooks.

Parses input .ipynb / .py files, copies them to eval/real_world_reproducibility/notebooks/,
and populates or updates eval/real_world_reproducibility/ground_truth.json with starter
annotation templates.

Enhanced (v3) to record extended provenance metadata per notebook:
  sha256, collection timestamp, source URL, license, commit_ref, repo_id,
  parser status, and evaluation_status.  These fields support research
  transparency and reproducibility of the corpus collection step.

Usage:
    python -m eval.ingest_real_world --input_dir path/to/raw_notebooks

Optional:
    --provenance_csv  path/to/provenance_log.csv
        If supplied, each row must have columns:
          filename, source_url, license, collected_at[, commit_ref, repo_id]
        Rows are matched to input files by filename (basename).
        Missing rows default to empty/unknown provenance fields.

Provenance CSV columns (all optional except filename):
    filename       — basename of the notebook file (required for matching)
    source_url     — stable URL to the original notebook or repository
    repo_id        — repository identifier (e.g. "owner/repo" on GitHub)
    commit_ref     — git commit SHA or Kaggle kernel version at time of download
    license        — SPDX license identifier (e.g. "MIT", "Apache-2.0", "CC-BY-SA-4.0")
    collected_at   — ISO-8601 timestamp of when the file was downloaded
    notes          — free-text notes (e.g. limitations, access caveats)

Evaluation status values (stored in each notebook entry):
    null           — not yet annotated (default after ingestion)
    "confirmed"    — confirmed target issue present (annotated)
    "no_issue"     — confirmed no target issue (annotated)
    "uncertain"    — insufficient evidence to decide
    "unable"       — notebook could not be evaluated (e.g. parser failure)
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import shutil
from datetime import datetime, timezone
from pathlib import Path

from pipelineguardian.tools.notebook_parser import load_source

HERE = os.path.dirname(__file__)
BENCHMARK_DIR = os.path.join(HERE, "real_world_reproducibility")
TARGET_NB_DIR = os.path.join(BENCHMARK_DIR, "notebooks")
GT_PATH = os.path.join(BENCHMARK_DIR, "ground_truth.json")

# Valid values for the evaluation_status field.
VALID_EVALUATION_STATUSES = (None, "confirmed", "no_issue", "uncertain", "unable")


def _sha256(path: str) -> str:
    """Compute the SHA-256 hex digest of the file at *path*."""
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def _load_provenance_csv(csv_path: str) -> dict[str, dict]:
    """
    Load optional provenance metadata from a CSV file.

    Returns a dict keyed by filename (basename) with fields:
        source_url, repo_id, commit_ref, license, collected_at, notes
    """
    result: dict[str, dict] = {}
    if not csv_path or not os.path.exists(csv_path):
        return result
    with open(csv_path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            fname = row.get("filename", "").strip()
            if fname:
                result[fname] = {
                    "source_url": row.get("source_url", "").strip(),
                    "repo_id": row.get("repo_id", "").strip(),
                    "commit_ref": row.get("commit_ref", "").strip(),
                    "license": row.get("license", "").strip(),
                    "collected_at": row.get("collected_at", "").strip(),
                    "notes": row.get("notes", "").strip(),
                }
    return result


def validate_evaluation_status(status) -> bool:
    """Return True if *status* is a valid evaluation_status value."""
    return status in VALID_EVALUATION_STATUSES


def load_existing_gt() -> dict:
    if os.path.exists(GT_PATH):
        try:
            with open(GT_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {
        "description": "Real-world reproducibility benchmark ground truth",
        "version": "1.0",
        "status": "UNFROZEN",
        "notes": (
            "Corpus structure initialized. Populate with real public notebooks "
            "using python -m eval.ingest_real_world and annotate labels against "
            "eval/rubrics/reproducibility_rubric.md prior to freezing."
        ),
        "notebooks": {}
    }


def ingest(input_dir: str, provenance_csv: str = "") -> None:
    os.makedirs(TARGET_NB_DIR, exist_ok=True)
    gt = load_existing_gt()

    input_path = Path(input_dir)
    if not input_path.exists():
        print(f"Error: input directory {input_dir} does not exist.")
        return

    provenance = _load_provenance_csv(provenance_csv)

    files = [p for p in input_path.glob("*") if p.suffix.lower() in (".py", ".ipynb")]
    print(f"Found {len(files)} candidate notebook/script files in {input_dir}.")

    # Build a set of already-ingested source basenames so we can skip them
    # on a second run without generating a new nb_id.
    already_ingested_names: set[str] = set()
    for entry in gt["notebooks"].values():
        orig = entry.get("original_path", "")
        if orig:
            already_ingested_names.add(os.path.basename(orig))

    # Next available index starts after the current count of notebooks
    next_idx = len(gt["notebooks"]) + 1
    ingested = 0
    skipped = 0
    for fpath in sorted(files):
        if fpath.name in already_ingested_names:
            skipped += 1
            print(f"  [SKIP] {fpath.name} already in ground_truth.json")
            continue

        nb_id = f"rw_nb_{next_idx:03d}"
        next_idx += 1
        dest_filename = f"{nb_id}_{fpath.name}"
        dest_path = os.path.join(TARGET_NB_DIR, dest_filename)

        shutil.copy2(fpath, dest_path)

        # Compute provenance fields
        sha256_hash = _sha256(dest_path)
        ingest_ts = datetime.now(timezone.utc).isoformat()
        prov = provenance.get(fpath.name, {})

        # Parse source to confirm loadability (never executes any code)
        parser_ok = True
        try:
            pset = load_source(dest_path)
            is_notebook = pset.is_notebook
        except Exception as exc:
            parser_ok = False
            is_notebook = fpath.suffix.lower() == ".ipynb"
            print(f"  [WARN] Parser failed for {fpath.name}: {exc}")

        # Notebooks that fail to parse cannot be reliably evaluated
        initial_eval_status = None if parser_ok else "unable"

        gt["notebooks"][nb_id] = {
            "file_name": dest_filename,
            "original_path": str(fpath),
            "is_notebook": is_notebook,
            # --- provenance block (required for research transparency) ---
            "provenance": {
                "source_url": prov.get("source_url", ""),
                "repo_id": prov.get("repo_id", ""),
                "commit_ref": prov.get("commit_ref", ""),
                "license": prov.get("license", ""),
                "collected_at": prov.get("collected_at", ingest_ts),
                "ingested_at": ingest_ts,
                "sha256": sha256_hash,
                "parser_ok": parser_ok,
                "notes": prov.get("notes", ""),
            },
            # --- per-subcheck binary labels (null until annotated) ---
            "labels": {
                "missing_python_seed": None,
                "missing_numpy_seed": None,
                "missing_pytorch_seed": None,
                "missing_random_state": None,
                "unpinned_dependencies": None
            },
            # evaluation_status values: null | "confirmed" | "no_issue" | "uncertain" | "unable"
            "evaluation_status": initial_eval_status,
            "annotator_notes": "",
            "labeled": False,
        }
        ingested += 1
        print(
            f"  [OK]   {nb_id} ← {fpath.name}  sha256={sha256_hash[:12]}…  "
            f"parser_ok={parser_ok}  eval_status={initial_eval_status!r}"
        )

    with open(GT_PATH, "w", encoding="utf-8") as f:
        json.dump(gt, f, indent=2)

    print(
        f"\nIngestion complete. {ingested} new / {skipped} skipped. "
        f"Ground truth written to {GT_PATH}"
    )
    print(
        "\nNext steps:\n"
        "  1. Fill in 'source_url', 'repo_id', 'commit_ref', and 'license' in\n"
        "     provenance_log.csv if not already done.\n"
        "  2. Annotate labels against eval/rubrics/reproducibility_rubric.md.\n"
        "  3. Set 'evaluation_status' to 'confirmed', 'no_issue', 'uncertain', or 'unable'.\n"
        "  4. Run eval/compute_agreement.py for inter-rater agreement.\n"
        "  5. Freeze: set 'status': 'FROZEN' and record the git commit hash."
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Ingest real-world notebooks for reproducibility benchmark"
    )
    parser.add_argument(
        "--input_dir", required=True,
        help="Directory containing raw .ipynb or .py files"
    )
    parser.add_argument(
        "--provenance_csv", default="",
        help=(
            "Optional CSV with columns: filename,source_url,repo_id,commit_ref,"
            "license,collected_at,notes. "
            "Rows are matched to input files by basename."
        )
    )
    args = parser.parse_args()
    ingest(args.input_dir, provenance_csv=args.provenance_csv)
