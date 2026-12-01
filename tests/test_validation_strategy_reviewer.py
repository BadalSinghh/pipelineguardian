"""
test_validation_strategy_reviewer.py — Unit tests for
pipelineguardian/tools/validation_strategy_reviewer.py

Tests the review() function's input/output contract, ValidationJudgment
Pydantic model validation, _build_prompt() content, build_default_llm()
lazy-import behaviour, and error handling — all fully offline, without
network calls, real API keys, or nondeterministic LLM output.

Covered scenarios
-----------------
1. review() returns [] when LLM judges strategy appropriate.
2. review() returns a single Issue when LLM judges strategy inappropriate.
3. Returned Issue has the correct check_name, category, source, severity,
   confidence, message, evidence, and suggested_fix.
4. review() accepts a caller-supplied llm and does not call build_default_llm.
5. review() calls build_default_llm() when llm=None.
6. _build_prompt() includes each signal type when present.
7. _build_prompt() excludes absent signal types.
8. ValidationJudgment validates correctly with valid inputs.
9. ValidationJudgment raises ValidationError on missing required fields.
10. suggested_fix defaults to "" when omitted.
11. review() propagates LLM API exceptions (does not silently swallow them).
12. review() uses judgment.suggested_fix fallback when suggested_fix is empty.
13. Module-level import does NOT require GROQ_API_KEY to be set.
"""

from __future__ import annotations

import os
from unittest.mock import MagicMock, patch

import pytest
from pydantic import ValidationError

from pipelineguardian.models import (
    Category,
    Confidence,
    IssueSource,
    Severity,
)
from pipelineguardian.tools.schema_inspector import SchemaSignals
from pipelineguardian.tools.validation_strategy_reviewer import (
    ValidationJudgment,
    _build_prompt,
    review,
)
from pipelineguardian.tools.notebook_parser import ParsedSource


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------

def _make_pset(code: str = "X_train, X_test, y_train, y_test = train_test_split(X, y)") -> ParsedSource:
    return ParsedSource(source=code, path="test_case", is_notebook=False, line_to_cell={})


def _timestamp_signals() -> SchemaSignals:
    return SchemaSignals(timestamp_columns=["date"], group_columns=[], imbalance=None)


def _group_signals() -> SchemaSignals:
    return SchemaSignals(timestamp_columns=[], group_columns=["patient_id"], imbalance=None)


def _imbalance_signals() -> SchemaSignals:
    return SchemaSignals(
        timestamp_columns=[],
        group_columns=[],
        imbalance={"column": "label", "minority_ratio": 0.03},
    )


def _no_signals() -> SchemaSignals:
    return SchemaSignals(timestamp_columns=[], group_columns=[], imbalance=None)


def _make_llm(is_appropriate: bool, reasoning: str = "ok", suggested_fix: str = "") -> MagicMock:
    judgment = ValidationJudgment(
        is_appropriate=is_appropriate,
        reasoning=reasoning,
        suggested_fix=suggested_fix,
    )
    llm = MagicMock()
    llm.invoke.return_value = judgment
    return llm


# ---------------------------------------------------------------------------
# 1 & 2 — review() return value
# ---------------------------------------------------------------------------

def test_review_returns_empty_list_when_appropriate():
    llm = _make_llm(is_appropriate=True, reasoning="TimeSeriesSplit used correctly.")
    result = review(_make_pset(), _timestamp_signals(), llm=llm)
    assert result == []


def test_review_returns_one_issue_when_inappropriate():
    llm = _make_llm(
        is_appropriate=False,
        reasoning="Random split on time-series data causes lookahead leakage.",
        suggested_fix="Use TimeSeriesSplit or a chronological cutoff.",
    )
    issues = review(_make_pset(), _timestamp_signals(), llm=llm)
    assert len(issues) == 1


# ---------------------------------------------------------------------------
# 3 — Issue field contract
# ---------------------------------------------------------------------------

def test_issue_check_name():
    llm = _make_llm(False, "Grouped data requires GroupKFold.", "Use GroupKFold.")
    issue = review(_make_pset(), _group_signals(), llm=llm)[0]
    assert issue.check_name == "validation_strategy_mismatch"


def test_issue_category():
    llm = _make_llm(False, "Needs stratify.", "Add stratify=y.")
    issue = review(_make_pset(), _imbalance_signals(), llm=llm)[0]
    assert issue.category == Category.VALIDATION_STRATEGY


def test_issue_source():
    llm = _make_llm(False, "Bad split.", "Fix it.")
    issue = review(_make_pset(), _timestamp_signals(), llm=llm)[0]
    assert issue.source == IssueSource.LLM_CONTEXT


def test_issue_severity_is_high():
    llm = _make_llm(False, "Leakage risk.", "Fix split.")
    issue = review(_make_pset(), _timestamp_signals(), llm=llm)[0]
    assert issue.severity == Severity.HIGH


def test_issue_confidence_is_inferred():
    llm = _make_llm(False, "Inferred from signals.", "Fix split.")
    issue = review(_make_pset(), _timestamp_signals(), llm=llm)[0]
    assert issue.confidence == Confidence.INFERRED


def test_issue_message_equals_llm_reasoning():
    reasoning = "Random split on temporal data introduces lookahead bias."
    llm = _make_llm(False, reasoning, "Use TimeSeriesSplit.")
    issue = review(_make_pset(), _timestamp_signals(), llm=llm)[0]
    assert issue.message == reasoning


def test_issue_evidence_contains_signal_fields():
    llm = _make_llm(False, "Bad split.", "Fix.")
    signals = _timestamp_signals()
    issue = review(_make_pset(), signals, llm=llm)[0]
    assert "timestamp" in issue.evidence
    assert "group" in issue.evidence
    assert "imbalance" in issue.evidence


def test_issue_suggested_fix_from_llm():
    fix = "Replace train_test_split with TimeSeriesSplit(n_splits=5)."
    llm = _make_llm(False, "Bad split.", fix)
    issue = review(_make_pset(), _timestamp_signals(), llm=llm)[0]
    assert issue.suggested_fix == fix


# ---------------------------------------------------------------------------
# 4 & 5 — llm= injection and lazy build_default_llm
# ---------------------------------------------------------------------------

def test_review_uses_supplied_llm_not_default(monkeypatch):
    """build_default_llm must NOT be called when an llm is supplied."""
    llm = _make_llm(True)
    with patch(
        "pipelineguardian.tools.validation_strategy_reviewer.build_default_llm"
    ) as mock_build:
        review(_make_pset(), _timestamp_signals(), llm=llm)
    mock_build.assert_not_called()


def test_review_calls_build_default_llm_when_none_supplied():
    """When llm=None, review() must call build_default_llm()."""
    mock_llm = _make_llm(True)
    with patch(
        "pipelineguardian.tools.validation_strategy_reviewer.build_default_llm",
        return_value=mock_llm,
    ) as mock_build:
        review(_make_pset(), _timestamp_signals(), llm=None)
    mock_build.assert_called_once()


# ---------------------------------------------------------------------------
# 6 & 7 — _build_prompt content
# ---------------------------------------------------------------------------

def test_prompt_includes_timestamp_signal():
    pset = _make_pset()
    prompt = _build_prompt(pset, _timestamp_signals())
    assert "date" in prompt
    assert "Timestamp-like" in prompt


def test_prompt_includes_group_signal():
    pset = _make_pset()
    prompt = _build_prompt(pset, _group_signals())
    assert "patient_id" in prompt
    assert "Group/ID" in prompt


def test_prompt_includes_imbalance_signal():
    pset = _make_pset()
    signals = _imbalance_signals()
    prompt = _build_prompt(pset, signals)
    assert "imbalance" in prompt.lower() or "3.0%" in prompt


def test_prompt_excludes_absent_timestamp():
    pset = _make_pset()
    prompt = _build_prompt(pset, _group_signals())
    assert "Timestamp-like" not in prompt


def test_prompt_excludes_absent_group():
    pset = _make_pset()
    prompt = _build_prompt(pset, _timestamp_signals())
    assert "Group/ID" not in prompt


def test_prompt_includes_source_code():
    code = "X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=42)"
    pset = _make_pset(code)
    prompt = _build_prompt(pset, _timestamp_signals())
    assert code in prompt


def test_prompt_scopes_to_split_strategy_only():
    """The prompt must instruct the LLM to ignore random_state and seeds."""
    pset = _make_pset()
    prompt = _build_prompt(pset, _timestamp_signals())
    assert "random_state" in prompt  # mentioned as out-of-scope
    assert "out of scope" in prompt.lower() or "covered by separate" in prompt.lower()


# ---------------------------------------------------------------------------
# 8, 9, 10 — ValidationJudgment Pydantic model
# ---------------------------------------------------------------------------

def test_validation_judgment_valid():
    j = ValidationJudgment(is_appropriate=True, reasoning="Correct split.", suggested_fix="")
    assert j.is_appropriate is True
    assert j.reasoning == "Correct split."
    assert j.suggested_fix == ""


def test_validation_judgment_missing_is_appropriate_raises():
    with pytest.raises(ValidationError):
        ValidationJudgment(reasoning="ok")  # type: ignore[call-arg]


def test_validation_judgment_missing_reasoning_raises():
    with pytest.raises(ValidationError):
        ValidationJudgment(is_appropriate=True)  # type: ignore[call-arg]


def test_validation_judgment_suggested_fix_defaults_to_empty():
    j = ValidationJudgment(is_appropriate=False, reasoning="Bad split.")
    assert j.suggested_fix == ""


# ---------------------------------------------------------------------------
# 11 — API/provider exceptions propagate
# ---------------------------------------------------------------------------

def test_review_propagates_llm_exception():
    """If llm.invoke() raises, review() must NOT silently swallow the error."""
    llm = MagicMock()
    llm.invoke.side_effect = RuntimeError("API timeout")
    with pytest.raises(RuntimeError, match="API timeout"):
        review(_make_pset(), _timestamp_signals(), llm=llm)


def test_review_propagates_connection_error():
    llm = MagicMock()
    llm.invoke.side_effect = ConnectionError("DNS resolution failed")
    with pytest.raises(ConnectionError):
        review(_make_pset(), _timestamp_signals(), llm=llm)


# ---------------------------------------------------------------------------
# 12 — suggested_fix fallback when empty
# ---------------------------------------------------------------------------

def test_issue_suggested_fix_fallback_when_empty():
    """When judgment.suggested_fix == '', the fallback message is used."""
    llm = _make_llm(is_appropriate=False, reasoning="Inappropriate split.", suggested_fix="")
    issue = review(_make_pset(), _timestamp_signals(), llm=llm)[0]
    assert issue.suggested_fix  # must be non-empty
    assert "split strategy" in issue.suggested_fix.lower()


# ---------------------------------------------------------------------------
# 13 — Module import does not require GROQ_API_KEY
# ---------------------------------------------------------------------------

def test_module_import_does_not_need_api_key(monkeypatch):
    """
    Importing validation_strategy_reviewer must succeed even when GROQ_API_KEY
    is absent — because build_default_llm is lazy (deferred import at call time).
    """
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    # If the import already happened (module cached), re-importing is a no-op,
    # which is exactly the behaviour we want to confirm is safe.
    import importlib
    import pipelineguardian.tools.validation_strategy_reviewer as mod
    importlib.reload(mod)   # reload forces re-execution of module-level code
    assert hasattr(mod, "review")
    assert hasattr(mod, "ValidationJudgment")
