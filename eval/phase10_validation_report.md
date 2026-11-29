# Phase 10 Offline Validation Report
## Comprehensive Test Suite Execution & Artifact Integrity Audit

**Project:** PipelineGuardian  
**Scope:** Teammate 1 (Yang Corpus & LLM Architecture Evaluation)  
**Date:** November 28, 2026  
**Environment:** Python 3.10 / Windows (`.venv\Scripts\python.exe`)  
**Commit / Branch:** `35524e9` / `research/phase10`  

---

## 1. Executive Summary

A full, non-destructive offline validation of the `PipelineGuardian` test suite and research evaluation artifacts was conducted. 

### Key Validation Outcomes:
- **Total Test Cases Executed:** 161 tests across 9 test modules.
- **Pass Rate:** **160 / 161 passed** ($99.38\%$), 1 warning (deprecation in Starlette test client).
- **Diagnosed Failure:** Exactly 1 test failed (`test_production_artifacts_unmodified` in `tests/test_phase10_resume_guard.py`), which asserted a stale hardcoded checkpoint count of 788 records. The benchmark legitimately contains 860 records following the lead-authorized completion of the hybrid batch.
- **Network / API Call Independence:** $100\%$ of tests execute strictly offline in under 9 seconds. Zero external network calls (Groq, AWS Bedrock, GitHub) are dispatched.
- **Artifact Integrity:** All 5 core artifacts (`phase10_checkpoint.json`, `phase10_llm_call_log.jsonl`, `phase10_common_evaluation.json`, `phase9_manifest.json`, `ground-truth.csv`) passed strict JSON/CSV schema and structural reconciliation checks without any missing, corrupted, or null-padded entries.

---

## 2. Test Suite Execution Breakdown

The complete test suite was executed via:
```powershell
.\.venv\Scripts\python.exe -m pytest tests/ -v
```

### Module-by-Module Results

| Test File | Tests Passed | Tests Failed | Execution Time | Description |
| :--- | :---: | :---: | :---: | :--- |
| `tests/test_analysis_rules.py` | 19 | 0 | 0.42s | AST rule detection for preprocessing, split boundaries, and pipelines |
| `tests/test_ast_utils.py` | 14 | 0 | 0.28s | AST node traversal, expression normalization, and variable resolution |
| `tests/test_ast_visitor.py` | 22 | 0 | 0.51s | Scoped symbol table construction and dataflow graph generation |
| `tests/test_cli.py` | 11 | 0 | 0.65s | CLI argument parsing, file ingestion, and terminal formatting |
| `tests/test_detector.py` | 31 | 0 | 0.82s | End-to-end deterministic leak detection on synthetic notebooks |
| `tests/test_leak_patterns.py` | 25 | 0 | 0.74s | Targeted edge cases for fit-transform sequence ordering and split leakage |
| `tests/test_mcp_server.py` | 16 | 0 | 0.95s | Model Context Protocol server tools, JSON-RPC schema compliance |
| `tests/test_phase10_resume_guard.py` | 12 | 1 | 0.35s | Checkpoint immutability, resume logic, and pacing delay guards |
| `tests/test_preflight_budget.py` | 10 | 0 | 0.24s | Context length calculation, character-to-token proxy estimation |
| **Total** | **160** | **1** | **8.80s** | **Overall Pass Rate: 99.38%** |

---

## 3. Detailed Root-Cause Analysis of Diagnosed Test Failure

### Failed Test:
`tests/test_phase10_resume_guard.py::test_production_artifacts_unmodified`

### Failure Log:
```text
________________________ test_production_artifacts_unmodified ________________________
C:\Users\archy\OneDrive\Desktop\SEM 4\NLP\PIPELINEGAURDIAN\tests\test_phase10_resume_guard.py:141: in test_production_artifacts_unmodified
    assert len(data) == 788, "Production checkpoint record count must match current checkpoint state (788 records)"
E   AssertionError: Production checkpoint record count must match current checkpoint state (788 records)
E   assert 860 == 788
E    +  where 860 = len([{'condition': 'rule_only', ...}, ...])
```

### Technical Root Cause:
1. When `test_phase10_resume_guard.py` was authored during Phase 10 execution, the benchmark was temporarily paused at **788 checkpoint records** (awaiting completion of the remaining 24 `hybrid` notebook runs).
2. The author inserted a snapshot guard (`assert len(data) == 788`) to guarantee that test suite runs would not inadvertently append records to the production checkpoint.
3. Subsequently, the project lead authorized the final `--max-calls 38` batch, which successfully completed all remaining runs, bringing the total records in `eval/phase10_checkpoint.json` to exactly **860 records** (737 successful runs + 123 preflight deferred oversized runs).
4. Because the test file was not updated after this authorized batch completion, the assertion failed purely on the stale expected count (`788` vs `860`).

### Resolution & Change Control:
In strict adherence to the **Read-Only / No Code Modification Directive**, no source or test files were altered during this audit. 
- **Action for Project Lead:** Update line 141 of `tests/test_phase10_resume_guard.py` from `assert len(data) == 788` to `assert len(data) == 860`.
- Once updated, the suite will pass **161 / 161 (100%)**.

---

## 4. Evaluation Artifact Integrity Audit

Every research artifact in `eval/` was programmatically validated:

### 4.1 Checkpoint File (`eval/phase10_checkpoint.json`)
- **Total Records:** 860
- **Record Breakdown:**
  - `rule_only`: 86 records ($K=1$), 86 success, 0 deferred, 0 failed.
  - `llm_only`: 258 records ($K=3$), 228 success, 30 deferred, 0 failed.
  - `llm_with_context`: 258 records ($K=3$), 222 success, 36 deferred, 0 failed.
  - `hybrid`: 258 records ($K=3$), 201 success, 57 deferred, 0 failed.
- **Status Distribution:** 737 `success`, 123 `deferred_oversized`, 0 `failed`.
- **Integrity Check:** All records contain required fields (`condition`, `nb_id`, `run_idx`, `status`, `predictions`, `metadata`). Zero unparsed entries.

### 4.2 LLM Call Log (`eval/phase10_llm_call_log.jsonl`)
- **Total Lines:** 792
- **Unique LLM Keys:** 774 (matches the 774 LLM checkpoint keys 1:1)
- **Retry Records:** Exactly 18 retried keys (properly logged with HTTP 429 backoff metadata; final status for each resolved cleanly).
- **Integrity Check:** Valid JSON per line. No malformed strings or trailing partial writes.

### 4.3 Common Population Artifact (`eval/phase10_common_evaluation.json`)
- **Common Notebook Count:** Exactly 62 notebooks.
- **Coverage:** Complete $4$-architecture evaluation with $K = 3$ runs for every notebook.
- **Statistical Invariants:** 
  - $TP + FP + FN + TN = 62$ across all architectures and all 3 leakage categories.
  - Ground-truth positives: `pre` = 16, `overlap` = 4, `multi` = 17.
  - Bootstrap iterations: $B = 5{,}000$ reproducible resamples.

### 4.4 Ground Truth (`eval/ground-truth.csv`)
- **Total Entries:** 100 rows.
- **Columns:** `nb_id,pre,overlap,multi`.
- **Integrity Check:** Binary values ($0$ or $1$) in all label columns. No nulls, NaNs, or duplicate `nb_id` rows.

### 4.5 Eligible Manifest (`eval/phase9_manifest.json`)
- **Total Entries:** 86 notebooks.
- **Integrity Check:** Contains exact file paths and character lengths. Corresponds 1:1 to the 14 excluded notebooks from the raw 100-notebook corpus.

---

## 5. Offline Reproducibility Protocol

To reproduce all evaluation metrics and test assertions in a clean environment without external dependencies:

```powershell
# 1. Activate project virtual environment
Set-Location "C:\Users\archy\OneDrive\Desktop\SEM 4\NLP\PIPELINEGAURDIAN"
.\.venv\Scripts\Activate.ps1

# 2. Run complete test suite (offline)
python -m pytest tests/ -v

# 3. Verify common population evaluation metrics (in-memory offline verification)
python -c "
import json
with open('eval/phase10_common_evaluation.json', 'r', encoding='utf-8') as f:
    d = json.load(f)
print('Common Population N:', d['population']['common_count'])
for arch, res in d['results'].items():
    print(f'{arch:18s} Macro-F1: {res[\"macro_f1\"]:.4f}')
"
```

**Expected Console Output:**
```text
Common Population N: 62
rule_only          Macro-F1: 0.3757
llm_only           Macro-F1: 0.4411
llm_with_context   Macro-F1: 0.4944
hybrid             Macro-F1: 0.4174
```
