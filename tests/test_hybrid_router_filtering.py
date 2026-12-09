"""Tests for hybrid_router.py LLM finding category filtering."""
from pipelineguardian.models import Category, Confidence, Issue, IssueSource, Severity
from pipelineguardian.tools import hybrid_router, llm_context_auditor
from pipelineguardian.tools.notebook_parser import ParsedSource


def test_hybrid_router_filters_llm_findings_to_overlap_and_multitest(monkeypatch):
    pset = ParsedSource(
        source="x = 1\n",
        path="test.py",
        is_notebook=False,
        line_to_cell={},
    )

    def fake_llm_run(*args, **kwargs):
        return [
            Issue(
                category=Category.PREPROCESSING,
                severity=Severity.HIGH,
                confidence=Confidence.INFERRED,
                source=IssueSource.LLM_CONTEXT,
                check_name="fake_pre_check",
                message="Fake preprocessing finding",
                evidence="line 1",
                suggested_fix="none",
                line=1,
            ),
            Issue(
                category=Category.OVERLAP,
                severity=Severity.MEDIUM,
                confidence=Confidence.INFERRED,
                source=IssueSource.LLM_CONTEXT,
                check_name="fake_overlap_check",
                message="Fake overlap finding",
                evidence="line 1",
                suggested_fix="none",
                line=1,
            ),
        ]

    monkeypatch.setattr(llm_context_auditor, "run", fake_llm_run)
    report = hybrid_router.run_hybrid(pset, llm=object())
    check_names = [i.check_name for i in report.issues]
    assert "fake_pre_check" not in check_names
    assert "fake_overlap_check" in check_names
