"""
test_validation_benchmark.py — unit tests for run_benchmark() serialisation.

Verified behaviour:
- run_benchmark(output_path=None) returns a dict with all required top-level keys.
- All 11 ground-truth cases are represented in 'cases'.
- Each case entry carries the seven required fields.
- val_11 (no signals) is represented with abstained_gate=True and
  predicted_appropriate=True, without an LLM call.
- Confusion matrix totals sum to n_cases.
- accuracy matches the confusion matrix (correct / n).
- No API key or secret appears anywhere in the output.
- Writing to a temp path produces valid, round-trippable JSON.
- A gated case does not share the reasoning produced by the LLM path.

The LLM (Groq API) is never called: review() is replaced by a mock that
returns a configurable list of Issue objects.  Tests are fully offline.
"""

from __future__ import annotations

import json
import os
import tempfile
from unittest.mock import MagicMock, patch

import pytest

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

GATE_REASONING = "Skipped by schema_inspector gate (no signals)"
LLM_APPROPRIATE_REASONING = "LLM judged strategy appropriate."


def _make_issue(message: str = "mock issue"):
    """Return a minimal mock Issue object."""
    issue = MagicMock()
    issue.message = message
    return issue


def _run_with_mock(mock_llm_results: dict[str, list]) -> dict:
    """
    Call run_benchmark(output_path=None) with review() patched.

    mock_llm_results maps case id → list[Issue].  Cases not in the dict
    receive an empty list (LLM judges appropriate).
    """
    def _fake_review(pset, sig, llm=None):
        return mock_llm_results.get(pset.path, [])

    with patch("eval.run_validation_benchmark.review", side_effect=_fake_review):
        from eval.run_validation_benchmark import run_benchmark
        return run_benchmark(output_path=None)


# ---------------------------------------------------------------------------
# Top-level structure
# ---------------------------------------------------------------------------

REQUIRED_TOP_LEVEL_KEYS = {
    "run_timestamp", "llm_model", "prompt_version", "benchmark_version",
    "n_cases", "accuracy", "tp", "fp", "fn", "tn", "cases",
}

REQUIRED_CASE_KEYS = {
    "id", "signal_type", "expected_appropriate", "predicted_appropriate",
    "correct", "abstained_gate", "reasoning",
}


def test_result_has_required_top_level_keys():
    result = _run_with_mock({})
    assert REQUIRED_TOP_LEVEL_KEYS <= result.keys(), (
        f"Missing keys: {REQUIRED_TOP_LEVEL_KEYS - result.keys()}"
    )


def test_result_has_eleven_cases():
    result = _run_with_mock({})
    assert result["n_cases"] == 11
    assert len(result["cases"]) == 11


def test_each_case_has_required_fields():
    result = _run_with_mock({})
    for case in result["cases"]:
        missing = REQUIRED_CASE_KEYS - case.keys()
        assert not missing, f"Case {case.get('id')} missing fields: {missing}"


# ---------------------------------------------------------------------------
# val_11 gating behaviour
# ---------------------------------------------------------------------------

def test_val_11_is_abstained_gate():
    result = _run_with_mock({})
    val11 = next(c for c in result["cases"] if c["id"] == "val_11_no_signals_standard_split")
    assert val11["abstained_gate"] is True


def test_val_11_predicted_appropriate():
    result = _run_with_mock({})
    val11 = next(c for c in result["cases"] if c["id"] == "val_11_no_signals_standard_split")
    assert val11["predicted_appropriate"] is True


def test_val_11_reasoning_is_gate_message():
    result = _run_with_mock({})
    val11 = next(c for c in result["cases"] if c["id"] == "val_11_no_signals_standard_split")
    assert val11["reasoning"] == GATE_REASONING


def test_val_11_correct_because_expected_appropriate():
    result = _run_with_mock({})
    val11 = next(c for c in result["cases"] if c["id"] == "val_11_no_signals_standard_split")
    # expected_is_appropriate=True, predicted_appropriate=True → correct
    assert val11["correct"] is True


# ---------------------------------------------------------------------------
# LLM-reviewed cases — abstained_gate is False when signals trigger
# ---------------------------------------------------------------------------

def test_triggered_cases_are_not_abstained():
    result = _run_with_mock({})
    triggered = [c for c in result["cases"] if c["id"] != "val_11_no_signals_standard_split"]
    for case in triggered:
        assert case["abstained_gate"] is False, (
            f"{case['id']} should have abstained_gate=False (has trigger signals)"
        )


def test_triggered_correct_reasoning_when_llm_approves():
    result = _run_with_mock({})  # all mock results are [] → appropriate
    triggered = [c for c in result["cases"] if c["id"] != "val_11_no_signals_standard_split"]
    for case in triggered:
        assert case["reasoning"] == LLM_APPROPRIATE_REASONING


# ---------------------------------------------------------------------------
# Confusion matrix arithmetic
# ---------------------------------------------------------------------------

def test_confusion_matrix_sums_to_n_cases():
    result = _run_with_mock({})
    total = result["tp"] + result["fp"] + result["fn"] + result["tn"]
    assert total == result["n_cases"]


def test_accuracy_matches_confusion_matrix():
    result = _run_with_mock({})
    correct_from_cm = result["tp"] + result["tn"]
    expected_accuracy = round(correct_from_cm / result["n_cases"], 4)
    assert result["accuracy"] == expected_accuracy


def test_perfect_mocks_give_fn_for_every_negative():
    """
    When mock always returns [] (appropriate), all 3 negatives are missed → FN=3.
    """
    result = _run_with_mock({})  # all appropriate predictions
    assert result["fn"] == 3   # val_01, val_05, val_08 are missed
    assert result["fp"] == 0
    assert result["tp"] == 0


def test_mock_flagging_all_gives_tp_and_fp():
    """
    When mock flags every triggered case, negatives → TP, positives → FP.
    val_11 is gated (not counted in FP).
    """
    triggered_ids = [
        "val_01_time_series_random_split",
        "val_02_time_series_temporal_split",
        "val_03_time_series_split_class",
        "val_04_timestamp_irrelevant_metadata",
        "val_05_grouped_random_split",
        "val_06_grouped_groupkfold_split",
        "val_07_grouped_groupshufflesplit",
        "val_08_imbalanced_unstratified_split",
        "val_09_imbalanced_stratified_split",
        "val_10_imbalanced_stratifiedkfold",
    ]
    mock_results = {cid: [_make_issue("flagged")] for cid in triggered_ids}
    result = _run_with_mock(mock_results)

    # 3 true negatives (val_01, val_05, val_08) → TP
    assert result["tp"] == 3
    # 7 true positives (val_02..04, val_06..07, val_09..10) → FP (LLM wrongly flagged)
    assert result["fp"] == 7
    # val_11 gated → TN
    assert result["tn"] == 1
    assert result["fn"] == 0


# ---------------------------------------------------------------------------
# JSON serialisation — no secrets, valid round-trip
# ---------------------------------------------------------------------------

def test_output_json_is_valid_and_round_trips():
    with tempfile.NamedTemporaryFile(suffix=".json", delete=False) as f:
        tmp_path = f.name
    try:
        with patch("eval.run_validation_benchmark.review", return_value=[]):
            from eval.run_validation_benchmark import run_benchmark
            run_benchmark(output_path=tmp_path)

        with open(tmp_path, "r", encoding="utf-8") as f:
            loaded = json.load(f)

        assert loaded["n_cases"] == 11
        assert len(loaded["cases"]) == 11
    finally:
        os.unlink(tmp_path)


def test_output_contains_no_api_key():
    with tempfile.NamedTemporaryFile(suffix=".json", delete=False) as f:
        tmp_path = f.name
    try:
        with patch("eval.run_validation_benchmark.review", return_value=[]):
            from eval.run_validation_benchmark import run_benchmark
            run_benchmark(output_path=tmp_path)

        raw = open(tmp_path, encoding="utf-8").read()
        # Groq keys always start with "gsk_"
        assert "gsk_" not in raw, "API key fragment found in output file"
        assert "GROQ_API_KEY" not in raw, "Env var name found in output file"
    finally:
        os.unlink(tmp_path)


def test_output_has_llm_model_and_prompt_version():
    with tempfile.NamedTemporaryFile(suffix=".json", delete=False) as f:
        tmp_path = f.name
    try:
        with patch("eval.run_validation_benchmark.review", return_value=[]):
            from eval.run_validation_benchmark import run_benchmark
            run_benchmark(output_path=tmp_path)

        loaded = json.load(open(tmp_path, encoding="utf-8"))
        assert loaded["llm_model"]      # non-empty string
        assert loaded["prompt_version"] # non-empty string
        assert loaded["run_timestamp"]  # non-empty string
    finally:
        os.unlink(tmp_path)


def test_output_path_none_does_not_write_file(tmp_path):
    """Passing output_path=None must not create any file."""
    before = set(tmp_path.iterdir())
    with patch("eval.run_validation_benchmark.review", return_value=[]):
        from eval.run_validation_benchmark import run_benchmark
        run_benchmark(output_path=None)
    after = set(tmp_path.iterdir())
    assert before == after, "run_benchmark wrote a file when output_path=None"
