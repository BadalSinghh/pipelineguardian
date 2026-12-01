# Phase 10 Offline Validation Report (Reconciled Copy)

> **Audit Reconciliation Notice:** Reconciled against `origin/main` (`d150607`) on 2026-12-01. Fixed §1/§2/§3 (stale `788` failure and 7 non-existent test filenames), §4.1 (swapped checkpoint `success`/`deferred_oversized` counts and wrong field names), §4.4 (wrong GT path, header, and label format), and §5 (wrong JSON keys in Python snippet).

---

## 1. Executive Summary

- **Test Suite Status on `origin/main` (`d150607`):** **237 / 237 passed** across **23 test files** (verified from `docs/submission/test_run_output.txt`; `tests/test_phase10_resume_guard.py:141` already asserts `len(data) == 860` as of commit `9009f30`).
- **Network / API Call Independence:** 100% of unit/offline tests execute without external Groq or GitHub API calls.
- **Artifact Integrity:** All core artifacts (`eval/phase10_checkpoint.json`, `eval/phase10_llm_call_log.jsonl`, `eval/phase10_common_evaluation.json`, `eval/phase9_manifest.json`, `eval/yang_corpus/ground_truth/ground-truth.csv`) reconcile cleanly.

---

## 2. Actual Test Modules on `origin/main` (`tests/`)

The 23 test modules in `origin/main` (`237 passed` in `docs/submission/test_run_output.txt`) are:
`test_agent.py`, `test_api.py`, `test_cli.py`, `test_compute_agreement.py`, `test_conditions_dispatch.py`, `test_context_builder.py`, `test_context_builder_no_rule_import.py`, `test_detectors_against_fixtures.py`, `test_hybrid_router.py`, `test_ingest_real_world.py`, `test_llm_context_auditor.py`, `test_llm_only_auditor.py`, `test_models.py`, `test_multitest_detector.py`, `test_overlap_detector.py`, `test_phase10_resume_guard.py`, `test_phase10_runner_safety.py`, `test_reproducibility_checker.py`, `test_schema_inspector.py`, `test_statistics_reproducibility.py`, `test_validation_benchmark.py`, `test_validation_strategy_reviewer.py`, `test_yang_eval.py`.

---

## 3. Evaluation Artifact Integrity Audit

### 3.1 Checkpoint File (`eval/phase10_checkpoint.json`)
- **Total Records:** **860**
- **Record Breakdown (Authoritative):**
  - `rule_only`: 86 records ($K=1$), **86** `success`, **0** `deferred_oversized`, **0** `failed`.
  - `llm_only`: 258 records ($K=3$), **216** `success`, **42** `deferred_oversized` (`21` preflight 7k ITPM + `21` runtime 429 OTPM), **0** `failed`.
  - `llm_with_context`: 258 records ($K=3$), **207** `success`, **51** `deferred_oversized` (`24` preflight 7k ITPM + `27` runtime 429 OTPM), **0** `failed`.
  - `hybrid`: 258 records ($K=3$), **228** `success`, **30** `deferred_oversized` (`21` preflight 7k ITPM + `9` runtime 429 OTPM), **0** `failed`.
- **Status Distribution:** **737** `success`, **123** `deferred_oversized`, **0** `failed`.
- **Schema Keys:** `condition`, `nb_id`, `run_index`, `timestamp`, `latency_s`, `status`, `predictions`, `model`, `provider`, `prompt_version`, `attempts` (plus `reason`, `error`, `error_type`, `error_category` on deferred records).

### 3.2 LLM Call Log (`eval/phase10_llm_call_log.jsonl`)
- **Total Lines:** **792** (`651` `success`, `123` `deferred_oversized`, `18` `failed` transient retries).
- **Unique LLM Keys:** **774** (matches the 774 LLM checkpoint keys 1:1).
- **Telemetry Note:** Actual API token counts are **not** logged.

### 3.3 Common Population Artifact (`eval/phase10_common_evaluation.json`)
- **Common Notebook Count (`population.common_scored_count_N`):** **62** notebooks (`1` run for `rule_only`, `3` runs for each LLM condition).
- **Statistical Invariants:** $TP + FP + FN + TN = 62$ across all 4 architectures and 3 categories (`pre`: 16 pos, `overlap`: 4 pos, `multi`: 17 pos); bootstrap $B = 5{,}000$.

### 3.4 Ground Truth (`eval/yang_corpus/ground_truth/ground-truth.csv`)
- **Total Entries:** **100** rows (`nb,model,pre,overlap,multi,`).
- **Raw Values:** `'Y'`, `'Y (...)'`, `'N'`, and **34 blank cells** in `pre`/`overlap`/`multi` (`binarize()` maps `Y*` $\to$ `True`, `N*` and blanks $\to$ `False`).

### 3.5 Eligible Manifest (`eval/phase9_manifest.json`)
- **Total Entries:** **86** notebooks (`100` GT rows minus `13` AST syntax errors and `1` oversized file `2021-09-02/nb_1449.py` at 51,329 chars).

---

## 4. Offline Verification Snippet (Corrected Keys)

```python
import json
with open("eval/phase10_common_evaluation.json", "r", encoding="utf-8") as f:
    d = json.load(f)
print("Common Population N:", d["population"]["common_scored_count_N"])
for arch, res in d["architecture_metrics_common_N62"].items():
    print(f"{arch:18s} Macro-F1: {res['macro_f1']:.4f}")
```
