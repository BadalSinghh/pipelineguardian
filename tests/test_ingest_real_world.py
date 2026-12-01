"""
test_ingest_real_world.py — Unit tests for eval/ingest_real_world.py (v3).

Covers:
- Ingesting a single valid .py file produces a ground_truth entry with all
  required fields (provenance block, labels, labeled=False, parser_ok).
- SHA-256 hash is a 64-character hex string.
- ingested_at is a non-empty ISO-8601 string.
- Labels are all None after ingestion (no fabricated annotations).
- evaluation_status is None after ingestion of a parseable notebook.
- evaluation_status is 'unable' after ingestion of an unparseable file.
- Provenance block includes commit_ref, repo_id, and notes fields.
- Ingesting the same file twice (same nb_id) does not create a duplicate entry.
- A missing input directory prints an error without crashing.
- Optional provenance CSV populates source_url, license, repo_id, commit_ref,
  and notes when matched.
- Files that fail to parse are still ingested with parser_ok=False.
- validate_evaluation_status() accepts all valid status values and rejects others.

No API key or external network call is made. A temporary directory is used
for all filesystem side-effects.
"""

from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path

import pytest

from eval.ingest_real_world import (
    ingest,
    _sha256,
    validate_evaluation_status,
    VALID_EVALUATION_STATUSES,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

SIMPLE_PY = "import sklearn\nfrom sklearn.model_selection import train_test_split\n"


def _write_py(directory: str, name: str = "example.py", content: str = SIMPLE_PY) -> str:
    path = os.path.join(directory, name)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)
    return path


def _redirect_and_ingest(tmp_path, input_dir_str, provenance_csv="") -> dict:
    """Run ingest() with GT path and notebooks dir redirected to tmp_path."""
    import eval.ingest_real_world as m
    orig_gt = m.GT_PATH
    orig_nb = m.TARGET_NB_DIR
    gt_path = str(tmp_path / "ground_truth.json")
    nb_dir = str(tmp_path / "notebooks")
    m.GT_PATH = gt_path
    m.TARGET_NB_DIR = nb_dir
    try:
        ingest(input_dir_str, provenance_csv=provenance_csv)
    finally:
        m.GT_PATH = orig_gt
        m.TARGET_NB_DIR = orig_nb
    with open(gt_path, encoding="utf-8") as f:
        return json.load(f)


# ---------------------------------------------------------------------------
# _sha256 helper
# ---------------------------------------------------------------------------

def test_sha256_returns_64_char_hex(tmp_path):
    p = tmp_path / "test.py"
    p.write_text("hello")
    digest = _sha256(str(p))
    assert len(digest) == 64
    assert all(c in "0123456789abcdef" for c in digest)


def test_sha256_is_deterministic(tmp_path):
    p = tmp_path / "test.py"
    p.write_text("hello")
    assert _sha256(str(p)) == _sha256(str(p))


def test_sha256_differs_for_different_content(tmp_path):
    p1 = tmp_path / "a.py"
    p2 = tmp_path / "b.py"
    p1.write_text("aaa")
    p2.write_text("bbb")
    assert _sha256(str(p1)) != _sha256(str(p2))


# ---------------------------------------------------------------------------
# validate_evaluation_status()
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("status", [None, "confirmed", "no_issue", "uncertain", "unable"])
def test_valid_evaluation_statuses_accepted(status):
    assert validate_evaluation_status(status) is True


@pytest.mark.parametrize("status", ["", "CONFIRMED", "yes", 1, True, "done", "ok"])
def test_invalid_evaluation_statuses_rejected(status):
    assert validate_evaluation_status(status) is False


def test_valid_statuses_constant_contains_expected_values():
    assert None in VALID_EVALUATION_STATUSES
    assert "confirmed" in VALID_EVALUATION_STATUSES
    assert "no_issue" in VALID_EVALUATION_STATUSES
    assert "uncertain" in VALID_EVALUATION_STATUSES
    assert "unable" in VALID_EVALUATION_STATUSES


# ---------------------------------------------------------------------------
# ingest() — single file / required fields
# ---------------------------------------------------------------------------

def test_ingest_produces_ground_truth_entry(tmp_path):
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    _write_py(str(input_dir))

    gt = _redirect_and_ingest(tmp_path, str(input_dir))

    assert "rw_nb_001" in gt["notebooks"]
    entry = gt["notebooks"]["rw_nb_001"]
    assert entry["labeled"] is False
    assert "provenance" in entry
    prov = entry["provenance"]
    assert len(prov["sha256"]) == 64
    assert prov["parser_ok"] is True
    assert prov["ingested_at"]  # non-empty string


def test_ingest_labels_are_all_null(tmp_path):
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    _write_py(str(input_dir))

    gt = _redirect_and_ingest(tmp_path, str(input_dir))

    labels = gt["notebooks"]["rw_nb_001"]["labels"]
    for v in labels.values():
        assert v is None, f"Expected null label, got {v!r}"


def test_ingest_required_label_keys_present(tmp_path):
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    _write_py(str(input_dir))

    gt = _redirect_and_ingest(tmp_path, str(input_dir))

    labels = gt["notebooks"]["rw_nb_001"]["labels"]
    expected_keys = {
        "missing_python_seed", "missing_numpy_seed", "missing_pytorch_seed",
        "missing_random_state", "unpinned_dependencies"
    }
    assert expected_keys == set(labels.keys())


def test_ingest_evaluation_status_is_null_for_parseable(tmp_path):
    """A successfully parsed notebook must start with evaluation_status=None."""
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    _write_py(str(input_dir))

    gt = _redirect_and_ingest(tmp_path, str(input_dir))

    assert gt["notebooks"]["rw_nb_001"]["evaluation_status"] is None


def test_ingest_evaluation_status_is_unable_for_parse_failure(tmp_path):
    """Notebooks that fail to parse must have evaluation_status='unable'."""
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    # Write a deliberately broken .ipynb (not valid JSON)
    bad_nb = input_dir / "broken.ipynb"
    bad_nb.write_text("this is not valid json { {{ }}")

    gt = _redirect_and_ingest(tmp_path, str(input_dir))

    nb_ids = list(gt["notebooks"].keys())
    assert len(nb_ids) == 1
    entry = gt["notebooks"][nb_ids[0]]
    assert entry["provenance"]["parser_ok"] is False
    assert entry["evaluation_status"] == "unable"


def test_ingest_provenance_block_has_repo_id_and_commit_ref(tmp_path):
    """After ingestion without CSV, repo_id and commit_ref must be present (empty)."""
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    _write_py(str(input_dir))

    gt = _redirect_and_ingest(tmp_path, str(input_dir))

    prov = gt["notebooks"]["rw_nb_001"]["provenance"]
    assert "repo_id" in prov
    assert "commit_ref" in prov
    assert "notes" in prov
    assert prov["repo_id"] == ""
    assert prov["commit_ref"] == ""
    assert prov["notes"] == ""


def test_ingest_no_duplicate_on_second_run(tmp_path):
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    _write_py(str(input_dir))

    import eval.ingest_real_world as m
    orig_gt = m.GT_PATH
    orig_nb = m.TARGET_NB_DIR
    gt_path = str(tmp_path / "ground_truth.json")
    m.GT_PATH = gt_path
    m.TARGET_NB_DIR = str(tmp_path / "notebooks")

    try:
        ingest(str(input_dir))
        ingest(str(input_dir))  # second call — should skip, not create rw_nb_002
    finally:
        m.GT_PATH = orig_gt
        m.TARGET_NB_DIR = orig_nb

    with open(gt_path, encoding="utf-8") as f:
        gt = json.load(f)

    assert len(gt["notebooks"]) == 1


# ---------------------------------------------------------------------------
# ingest() — missing input directory
# ---------------------------------------------------------------------------

def test_ingest_missing_input_dir_does_not_crash(tmp_path, capsys):
    import eval.ingest_real_world as m
    orig_gt = m.GT_PATH
    orig_nb = m.TARGET_NB_DIR
    m.GT_PATH = str(tmp_path / "ground_truth.json")
    m.TARGET_NB_DIR = str(tmp_path / "notebooks")

    try:
        ingest("/nonexistent/path/does_not_exist_xyz")
    finally:
        m.GT_PATH = orig_gt
        m.TARGET_NB_DIR = orig_nb

    captured = capsys.readouterr()
    assert "Error" in captured.out or "does not exist" in captured.out


# ---------------------------------------------------------------------------
# ingest() — provenance CSV with extended fields
# ---------------------------------------------------------------------------

def test_ingest_with_provenance_csv(tmp_path):
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    _write_py(str(input_dir), name="mynotebook.py")

    # Write a provenance CSV with all fields
    csv_path = tmp_path / "prov.csv"
    csv_path.write_text(
        "filename,source_url,repo_id,commit_ref,license,collected_at,notes\n"
        "mynotebook.py,https://kaggle.com/some/kernel,owner/kernel-slug,"
        "abc123,CC BY-SA 4.0,2026-10-01T00:00:00Z,test note\n"
    )

    gt = _redirect_and_ingest(tmp_path, str(input_dir), provenance_csv=str(csv_path))

    prov = gt["notebooks"]["rw_nb_001"]["provenance"]
    assert prov["source_url"] == "https://kaggle.com/some/kernel"
    assert prov["repo_id"] == "owner/kernel-slug"
    assert prov["commit_ref"] == "abc123"
    assert prov["license"] == "CC BY-SA 4.0"
    assert prov["collected_at"] == "2026-10-01T00:00:00Z"
    assert prov["notes"] == "test note"


def test_ingest_with_provenance_csv_minimal_columns(tmp_path):
    """CSV with only source_url and license (v2 compatible) still works."""
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    _write_py(str(input_dir), name="mynotebook.py")

    csv_path = tmp_path / "prov_v2.csv"
    csv_path.write_text(
        "filename,source_url,license,collected_at\n"
        "mynotebook.py,https://kaggle.com/some/kernel,CC BY-SA 4.0,2026-10-01T00:00:00Z\n"
    )

    gt = _redirect_and_ingest(tmp_path, str(input_dir), provenance_csv=str(csv_path))

    prov = gt["notebooks"]["rw_nb_001"]["provenance"]
    assert prov["source_url"] == "https://kaggle.com/some/kernel"
    assert prov["license"] == "CC BY-SA 4.0"
    # Extended fields default to empty when not in CSV
    assert prov["repo_id"] == ""
    assert prov["commit_ref"] == ""


def test_ingest_without_provenance_csv_has_empty_source_url(tmp_path):
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    _write_py(str(input_dir))

    gt = _redirect_and_ingest(tmp_path, str(input_dir))

    prov = gt["notebooks"]["rw_nb_001"]["provenance"]
    assert prov["source_url"] == ""
    assert prov["license"] == ""


# ---------------------------------------------------------------------------
# Ground-truth schema validation
# ---------------------------------------------------------------------------

def test_gt_schema_has_required_top_level_keys(tmp_path):
    """ground_truth.json must always have description, version, status, notebooks."""
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    _write_py(str(input_dir))

    gt = _redirect_and_ingest(tmp_path, str(input_dir))

    for key in ("description", "version", "status", "notes", "notebooks"):
        assert key in gt, f"Missing top-level key: {key}"


def test_gt_notebook_entry_has_evaluation_status_key(tmp_path):
    """Each notebook entry must have an evaluation_status field."""
    input_dir = tmp_path / "raw"
    input_dir.mkdir()
    _write_py(str(input_dir))

    gt = _redirect_and_ingest(tmp_path, str(input_dir))

    for nb_id, entry in gt["notebooks"].items():
        assert "evaluation_status" in entry, (
            f"Notebook {nb_id} missing evaluation_status"
        )
        assert validate_evaluation_status(entry["evaluation_status"]), (
            f"Notebook {nb_id} has invalid evaluation_status: {entry['evaluation_status']!r}"
        )
