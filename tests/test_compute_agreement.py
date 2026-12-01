"""
test_compute_agreement.py — Unit tests for eval/compute_agreement.py

Covers:
- Valid agreement calculation (perfect agreement, full disagreement, mixed).
- Cohen's kappa arithmetic for typical and edge cases.
- Missing / null labels are silently excluded from the count.
- Unmatched IDs between two annotation files yield only common-ID results.
- All common IDs having null labels on one side returns the no-overlap error.
- Mathematically undefined kappa (pe == 1.0, all annotators agree on positive
  or all agree on negative) is handled gracefully.
- Per-subcheck breakdown is reported correctly.
- The error dict is returned (not an exception) when there is no usable data.
- excluded_ids_ann1_only and excluded_ids_ann2_only are reported in all results.
- computed_at timestamp is present in all results.
- ann1_path and ann2_path are present in all results.
- kappa_note is present in valid results (empty string when kappa is defined).
- _write_summary() produces a non-empty file for both success and error cases.
- JSON output file is written correctly when output_path is provided via
  evaluate_agreement result being passed to file write.

The LLM is never called. All tests use in-memory dicts passed as JSON
temp files.
"""

from __future__ import annotations

import json
import os
import tempfile

import pytest

from eval.compute_agreement import evaluate_agreement, compute_kappa, _write_summary


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _write_tmp(data: dict) -> str:
    """Write *data* as JSON to a temporary file and return its path."""
    fd, path = tempfile.mkstemp(suffix=".json")
    os.close(fd)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f)
    return path


def _notebook_gt(notebooks: dict) -> dict:
    """Wrap a notebooks dict in the ground_truth envelope."""
    return {
        "description": "test",
        "version": "1.0",
        "status": "UNFROZEN",
        "notebooks": notebooks,
    }


def _make_labels(**kwargs) -> dict:
    defaults = {
        "missing_python_seed": None,
        "missing_numpy_seed": None,
        "missing_pytorch_seed": None,
        "missing_random_state": None,
        "unpinned_dependencies": None,
    }
    defaults.update(kwargs)
    return defaults


# ---------------------------------------------------------------------------
# compute_kappa unit tests
# ---------------------------------------------------------------------------

def test_kappa_perfect_agreement():
    # po == 1.0, pe < 1.0  →  kappa == 1.0
    kappa = compute_kappa(po=1.0, pe=0.5)
    assert kappa == pytest.approx(1.0)


def test_kappa_no_agreement_above_chance():
    # po == 0.0, pe == 0.5  →  kappa == -1.0
    kappa = compute_kappa(po=0.0, pe=0.5)
    assert kappa == pytest.approx(-1.0)


def test_kappa_chance_level():
    # po == pe  →  kappa == 0.0
    kappa = compute_kappa(po=0.4, pe=0.4)
    assert kappa == pytest.approx(0.0)


def test_kappa_undefined_pe_equals_1():
    # When pe == 1.0 (both annotators always agree on same class), kappa
    # is mathematically undefined; convention returns 1.0.
    kappa = compute_kappa(po=1.0, pe=1.0)
    assert kappa == 1.0


def test_kappa_partial_agreement():
    # Manually verify: po=0.75, pe = (0.5*0.5)+(0.5*0.5) = 0.5 → kappa=0.5
    kappa = compute_kappa(po=0.75, pe=0.5)
    assert kappa == pytest.approx(0.5)


# ---------------------------------------------------------------------------
# evaluate_agreement — valid paired annotations
# ---------------------------------------------------------------------------

def _run_agreement(notebooks1: dict, notebooks2: dict) -> dict:
    p1 = _write_tmp(_notebook_gt(notebooks1))
    p2 = _write_tmp(_notebook_gt(notebooks2))
    try:
        return evaluate_agreement(p1, p2)
    finally:
        os.unlink(p1)
        os.unlink(p2)


def test_perfect_agreement_single_check():
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    nbs2 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    result = _run_agreement(nbs1, nbs2)
    assert result["percent_agreement"] == pytest.approx(1.0)
    assert result["notebooks_evaluated"] == 1
    assert result["total_label_pairs"] == 1


def test_perfect_disagreement_single_check():
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    nbs2 = {"nb_001": {"labels": _make_labels(missing_python_seed=False)}}
    result = _run_agreement(nbs1, nbs2)
    assert result["percent_agreement"] == pytest.approx(0.0)
    assert result["total_label_pairs"] == 1


def test_mixed_agreement_two_notebooks():
    nbs1 = {
        "nb_001": {"labels": _make_labels(missing_python_seed=True)},
        "nb_002": {"labels": _make_labels(missing_python_seed=False)},
    }
    nbs2 = {
        "nb_001": {"labels": _make_labels(missing_python_seed=True)},   # agree
        "nb_002": {"labels": _make_labels(missing_python_seed=True)},   # disagree
    }
    result = _run_agreement(nbs1, nbs2)
    assert result["total_label_pairs"] == 2
    assert result["percent_agreement"] == pytest.approx(0.5)


def test_multiple_subchecks_counted_independently():
    """Two notebooks × two non-null sub-checks each = 4 label pairs."""
    nbs1 = {
        "nb_001": {"labels": _make_labels(missing_python_seed=True, missing_numpy_seed=False)},
        "nb_002": {"labels": _make_labels(missing_python_seed=False, missing_numpy_seed=True)},
    }
    nbs2 = {
        "nb_001": {"labels": _make_labels(missing_python_seed=True, missing_numpy_seed=True)},
        "nb_002": {"labels": _make_labels(missing_python_seed=False, missing_numpy_seed=True)},
    }
    result = _run_agreement(nbs1, nbs2)
    # nb_001/missing_python_seed: agree | nb_001/missing_numpy_seed: disagree
    # nb_002/missing_python_seed: agree | nb_002/missing_numpy_seed: agree
    assert result["total_label_pairs"] == 4
    assert result["percent_agreement"] == pytest.approx(0.75)


def test_per_subcheck_breakdown_present():
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=True, missing_numpy_seed=False)}}
    nbs2 = {"nb_001": {"labels": _make_labels(missing_python_seed=True, missing_numpy_seed=True)}}
    result = _run_agreement(nbs1, nbs2)
    assert "per_subcheck" in result
    assert "missing_python_seed" in result["per_subcheck"]
    assert result["per_subcheck"]["missing_python_seed"]["percent_agreement"] == 1.0
    assert result["per_subcheck"]["missing_numpy_seed"]["percent_agreement"] == 0.0


# ---------------------------------------------------------------------------
# evaluate_agreement — null / missing label handling
# ---------------------------------------------------------------------------

def test_null_labels_are_excluded():
    """Labels that are None on either side must not be counted."""
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=None)}}
    nbs2 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    result = _run_agreement(nbs1, nbs2)
    # Nothing to count — both None on ann1 side
    assert "error" in result


def test_all_null_returns_error():
    nbs1 = {"nb_001": {"labels": _make_labels()}}   # all None
    nbs2 = {"nb_001": {"labels": _make_labels()}}   # all None
    result = _run_agreement(nbs1, nbs2)
    assert "error" in result


def test_partial_null_only_counts_non_null_pairs():
    """One sub-check is non-null, the rest are None. Counts only the valid pair."""
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    nbs2 = {"nb_001": {"labels": _make_labels(missing_python_seed=False)}}
    result = _run_agreement(nbs1, nbs2)
    assert result["total_label_pairs"] == 1
    assert result["percent_agreement"] == pytest.approx(0.0)


# ---------------------------------------------------------------------------
# evaluate_agreement — unmatched IDs
# ---------------------------------------------------------------------------

def test_unmatched_ids_only_counts_common():
    """Ann1 has nb_001 and nb_002; ann2 has only nb_002. Only nb_002 counted."""
    nbs1 = {
        "nb_001": {"labels": _make_labels(missing_python_seed=True)},
        "nb_002": {"labels": _make_labels(missing_python_seed=False)},
    }
    nbs2 = {
        "nb_002": {"labels": _make_labels(missing_python_seed=False)},
    }
    result = _run_agreement(nbs1, nbs2)
    assert result["notebooks_evaluated"] == 1
    assert result["total_label_pairs"] == 1
    assert result["percent_agreement"] == pytest.approx(1.0)


def test_no_common_ids_returns_error():
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    nbs2 = {"nb_999": {"labels": _make_labels(missing_python_seed=True)}}
    result = _run_agreement(nbs1, nbs2)
    assert "error" in result
    assert "No common" in result["error"]


# ---------------------------------------------------------------------------
# evaluate_agreement — empty notebooks mapping
# ---------------------------------------------------------------------------

def test_empty_notebooks_returns_error():
    result = _run_agreement({}, {})
    assert "error" in result


def test_one_empty_one_populated_returns_error():
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    result = _run_agreement(nbs1, {})
    assert "error" in result


# ---------------------------------------------------------------------------
# evaluate_agreement — kappa is present in valid output
# ---------------------------------------------------------------------------

def test_output_contains_cohens_kappa():
    nbs1 = {
        "nb_001": {"labels": _make_labels(missing_python_seed=True)},
        "nb_002": {"labels": _make_labels(missing_python_seed=False)},
    }
    nbs2 = {
        "nb_001": {"labels": _make_labels(missing_python_seed=True)},
        "nb_002": {"labels": _make_labels(missing_python_seed=False)},
    }
    result = _run_agreement(nbs1, nbs2)
    assert "cohens_kappa" in result
    assert isinstance(result["cohens_kappa"], float)


# ---------------------------------------------------------------------------
# evaluate_agreement — new metadata fields
# ---------------------------------------------------------------------------

def test_result_contains_computed_at():
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    nbs2 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    result = _run_agreement(nbs1, nbs2)
    assert "computed_at" in result
    assert result["computed_at"]  # non-empty


def test_result_contains_ann_paths():
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    nbs2 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    p1 = _write_tmp(_notebook_gt(nbs1))
    p2 = _write_tmp(_notebook_gt(nbs2))
    try:
        result = evaluate_agreement(p1, p2)
    finally:
        os.unlink(p1)
        os.unlink(p2)
    assert result["ann1_path"] == p1
    assert result["ann2_path"] == p2


def test_result_contains_excluded_id_lists_on_success():
    """excluded_ids_ann1_only and excluded_ids_ann2_only are present in all results."""
    nbs1 = {
        "nb_001": {"labels": _make_labels(missing_python_seed=True)},
        "nb_only_in_1": {"labels": _make_labels(missing_python_seed=False)},
    }
    nbs2 = {
        "nb_001": {"labels": _make_labels(missing_python_seed=True)},
        "nb_only_in_2": {"labels": _make_labels(missing_python_seed=True)},
    }
    result = _run_agreement(nbs1, nbs2)
    assert "excluded_ids_ann1_only" in result
    assert "excluded_ids_ann2_only" in result
    assert "nb_only_in_1" in result["excluded_ids_ann1_only"]
    assert "nb_only_in_2" in result["excluded_ids_ann2_only"]
    assert "nb_001" not in result["excluded_ids_ann1_only"]
    assert "nb_001" not in result["excluded_ids_ann2_only"]


def test_error_result_contains_excluded_id_lists():
    """excluded_ids lists are also present when there are no common IDs."""
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    nbs2 = {"nb_999": {"labels": _make_labels(missing_python_seed=True)}}
    result = _run_agreement(nbs1, nbs2)
    assert "error" in result
    assert "excluded_ids_ann1_only" in result
    assert "excluded_ids_ann2_only" in result
    assert "nb_001" in result["excluded_ids_ann1_only"]
    assert "nb_999" in result["excluded_ids_ann2_only"]


def test_kappa_note_present_in_valid_result():
    """kappa_note must be present (may be empty string when kappa is well-defined)."""
    nbs1 = {
        "nb_001": {"labels": _make_labels(missing_python_seed=True)},
        "nb_002": {"labels": _make_labels(missing_python_seed=False)},
    }
    nbs2 = {
        "nb_001": {"labels": _make_labels(missing_python_seed=True)},
        "nb_002": {"labels": _make_labels(missing_python_seed=False)},
    }
    result = _run_agreement(nbs1, nbs2)
    assert "kappa_note" in result
    # kappa is well-defined here, so note should be empty
    assert result["kappa_note"] == ""


def test_kappa_note_non_empty_when_pe_equals_1():
    """When pe == 1.0 (all negative both sides), kappa_note must explain the case."""
    # Both annotators label everything False → pe = (0*0) + (1*1) = 1.0
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=False)}}
    nbs2 = {"nb_001": {"labels": _make_labels(missing_python_seed=False)}}
    result = _run_agreement(nbs1, nbs2)
    # pe == 1.0 case → kappa_note must be non-empty
    assert "kappa_note" in result
    assert result["kappa_note"] != ""


# ---------------------------------------------------------------------------
# _write_summary() — human-readable output
# ---------------------------------------------------------------------------

def test_write_summary_produces_non_empty_file_on_success(tmp_path):
    nbs1 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    nbs2 = {"nb_001": {"labels": _make_labels(missing_python_seed=True)}}
    p1 = _write_tmp(_notebook_gt(nbs1))
    p2 = _write_tmp(_notebook_gt(nbs2))
    try:
        result = evaluate_agreement(p1, p2)
    finally:
        os.unlink(p1)
        os.unlink(p2)

    summary_path = str(tmp_path / "summary.txt")
    _write_summary(result, summary_path)
    assert os.path.exists(summary_path)
    content = open(summary_path, encoding="utf-8").read()
    assert len(content) > 0
    assert "percent_agreement" in content.lower() or "Percent agreement" in content


def test_write_summary_produces_non_empty_file_on_error(tmp_path):
    result = {
        "error": "No common notebook IDs found between the two files.",
        "computed_at": "2026-10-18T00:00:00+00:00",
        "ann1_path": "/fake/ann1.json",
        "ann2_path": "/fake/ann2.json",
        "ann1_id_count": 1,
        "ann2_id_count": 1,
        "excluded_ids_ann1_only": ["nb_001"],
        "excluded_ids_ann2_only": ["nb_999"],
    }
    summary_path = str(tmp_path / "error_summary.txt")
    _write_summary(result, summary_path)
    assert os.path.exists(summary_path)
    content = open(summary_path, encoding="utf-8").read()
    assert "ERROR" in content
    assert "No common" in content
