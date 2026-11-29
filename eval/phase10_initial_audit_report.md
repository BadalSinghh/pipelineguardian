# Phase 10 — Initial Repository & Artifact Audit Report (Phase 0)

**Date:** 2026-11-28  
**Auditor:** Teammate 1 (Yang Corpus + LLM Architecture Evaluation)  
**Project:** PipelineGuardian  
**Paper Title:** "Deterministic Analysis Meets Large Language Models: A Comparative Study of ML Notebook Auditing"  
**Project Lead:** Arushi Sagar  

---

## 1. Environment & Repository Status

- **Working Directory:** `C:\Users\archy\OneDrive\Desktop\SEM 4\NLP\PIPELINEGAURDIAN`
- **Active Branch:** `research/phase10`
- **HEAD Commit:** `35524e9 chore: checkpoint Phase 10 research progress`
- **Working Tree:** Contains uncommitted benchmark progress representing the completed Phase 10 run (788 -> 860 records):
  - `eval/phase10_benchmark_runner.py` (includes batch cap and artifact directory fixes)
  - `eval/phase10_checkpoint.json` (860 records)
  - `eval/phase10_full_benchmark_results.json` (updated with completed hybrid condition)
  - `eval/phase10_llm_call_log.jsonl` (792 call entries)
  - `eval/phase10_rule_only_baseline.json` (86 records)
  - `tests/test_phase10_resume_guard.py` (checkpoint count assertion)
- **Python Virtual Environment:** `.venv\Scripts\python.exe` (Python 3.11.0, pytest-8.2.0)
- **Test Suite Pass Rate:** **160 / 161 tests passed** (1 expected failure on obsolete checkpoint count assertion of 788 vs 860 in `test_phase10_resume_guard.py`).

---

## 2. Inventory of Existing Deliverables

| Deliverable Path | Type | Status | Description |
|---|---|---|---|
| `eval/phase10_checkpoint.json` | JSON Artifact | **Authoritative (Frozen)** | 860 records: 737 success, 123 deferred_oversized, 0 failed, 0 unattempted. |
| `eval/phase10_llm_call_log.jsonl` | JSONL Artifact | **Authoritative (Frozen)** | 792 lines across 774 unique LLM keys. Matches checkpoint keys 1:1. |
| `eval/phase10_full_benchmark_results.json` | JSON Artifact | **Authoritative (Frozen)** | Machine-readable results across all 4 architectures on the full 86 manifest. |
| `eval/phase10_rule_only_baseline.json` | JSON Artifact | **Authoritative (Frozen)** | Rule-only baseline results on 86 notebooks (Macro-F1 = 0.4080). |
| `eval/yang_corpus/ground_truth/ground-truth.csv` | CSV Artifact | **Authoritative (Frozen)** | 100 rows containing manual ground truth labels for `pre`, `overlap`, `multi`. |
| `eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb` | Notebook Artifact | **Authoritative (Frozen)** | Approved repaired notebook copy for AST evaluation (original syntax-invalid copy preserved in `notebooks/`). |
| `eval/yang_corpus/notebooks/` | Notebook Corpus | **Authoritative (Frozen)** | 99 Yang corpus notebooks. |
| `eval/phase10_benchmark_runner.py` | Python Script | **Authoritative (Frozen)** | Production runner engine (25s pacing, resume guard, batch cap, preflight check). |
| `eval/phase10_oversized_inputs/` | Directory | **Authoritative (Frozen)** | Oversized input analysis and manifests. |
| `tests/test_phase10_resume_guard.py` | Test Module | Test Suite | Offline regression tests for resume and duplicate protection logic. |
| `tests/test_phase10_runner_safety.py` | Test Module | Test Suite | Runner safety, timeout, and exception handling tests. |
| `C:\Users\archy\OneDrive\Desktop\SEM 4\NLP\PipelineGuardian\IEEE-based-research-paper.docx` | Document Draft | Reference | Team paper draft containing Abstract and Section I (Introduction) only. |
| `C:\Users\archy\OneDrive\Desktop\SEM 4\NLP\PipelineGuardian\PipelineGuardian_Implementation_Plan_for_Team.docx` | Document Draft | Reference | Team brief and responsibility definitions. |

---

## 3. Missing Deliverables (To Be Produced by Teammate 1)

1. **Phase 1: Final Corpus & Checkpoint Reconciliation Report** (`eval/phase10_corpus_reconciliation_report.md`): Full run-key level verification, repaired notebook handling, and audit trail.
2. **Phase 2: Common-Population Evaluation Artifact & Report** (`eval/phase10_common_evaluation.json` & `eval/phase10_common_evaluation_report.md`): Exact $N=62$ notebook ID intersection, confusion matrices, precision/recall/F1/Macro-F1, and 24-notebook exclusion details.
3. **Phase 3: Final Experimental Methodology Document** (`eval/phase10_methodology.md`): Formal paper-grade methodology covering corpus curation, architectures, execution protocol, rate-limit recovery, and reproducibility semantics.
4. **Phase 4: Research Results and Discussion Report** (`eval/phase10_research_results.md`): Rigorous analysis of why context helps, why overlap leakage is difficult across all systems, precision-recall trade-offs, and empirical findings.
5. **Phase 5: Paper Integration Package** (`eval/phase10_paper_integration.md`): Ready-to-copy IEEE-formatted sections covering Experimental Setup, Architecture Implementations, Results, Discussion, Limitations, and Reproducibility.
6. **Phase 6: Publication-Ready Tables & Figures** (`eval/phase10_publication_tables.md`): LaTeX and Markdown tables for overall comparison, per-category metrics, and McNemar statistical tests.
7. **Phase 7: Offline Validation Report** (`eval/phase10_validation_report.md`): Complete log of offline tests and reproducibility verification without external API calls.
8. **Phase 8: Final Handover Package & Checklist** (`eval/phase10_handover_package.md`): Executive summary, inventory, checklist, and handover communication addressed to Project Lead Arushi Sagar.

---

## 4. Inconsistencies & Anomalies Identified

1. **Test Assertion Stale in `test_phase10_resume_guard.py`:**
   Line 141 asserts `assert len(data) == 788`. This assertion was written during the intermediate November 8 checkpoint pause. Since the approved completion of the hybrid batch on November 21–22, the checkpoint legitimately contains **860 records**. The assertion failed in `pytest` (`860 == 788`).
2. **Historical Outdated Result Files:**
   `eval/yang_results.md` and `eval/yang_results.json` contain historical preliminary results from September 14 (Macro-F1 = 0.0513) on an early uncalibrated prompt. These must remain preserved as historical records but must be explicitly documented as superseded by the Phase 10 artifacts.
3. **Paper Draft Status:**
   The paper draft in `IEEE-based-research-paper.docx` only extends through Section I (Introduction). Experimental results, architecture details, and methodology are completely missing from the document, requiring full drafting of Teammate 1's sections.

---

## 5. Change Control: Files Requiring Updates vs. Files Untouched

### Files to Remain STRICTLY UNTOUCHED:
- All raw dataset files: `eval/yang_corpus/ground_truth/ground-truth.csv`, `eval/yang_corpus/notebooks/*`, `eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb`.
- All completed execution artifacts: `eval/phase10_checkpoint.json`, `eval/phase10_llm_call_log.jsonl`, `eval/phase10_full_benchmark_results.json`, `eval/phase10_rule_only_baseline.json`.
- Core pipeline and prompt configuration: `pipelineguardian/llm_config.py`, `eval/phase10_benchmark_runner.py`.

### Proposed Code Updates (Requires Documented Change):
- `tests/test_phase10_resume_guard.py` line 141: update assertion from `len(data) == 788` to `len(data) == 860` to reflect the final closed benchmark state.

---
*Audit completed without live API calls or artifact modification.*
