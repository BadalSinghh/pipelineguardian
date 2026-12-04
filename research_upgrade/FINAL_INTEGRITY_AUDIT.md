# PipelineGuardian — Final Research Integrity Audit

**Date:** 2026-12-04  
**Scope:** Consolidated offline verification of Priorities 1–7 prior to final paper revision.  
**Restrictions honored:** Zero API/Groq calls, no new models/datasets, no modifications to frozen Phase 10 artifacts, no paper edits, no commits/pushes, no file deletions.

---

## 1. Priority 1: Recomputed $N=44$ Ground-Truth Sensitivity Metrics

Regenerated directly from `eval/phase10_checkpoint.json`, `eval/phase10_common_evaluation.json`, and `eval/yang_corpus/ground_truth/ground-truth.csv` via `research_upgrade/run_final_integrity_audit.py` (excluding 18 blank/`model=N*` rows from $N=62$).

### Verified $N=44$ Per-Category & Macro-$F_1$ Table

| Architecture | Category | TP | FP | FN | TN | Precision | Recall | $F_1$ | Macro-$F_1$ |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `rule_only` | `pre` | 9 | 1 | 7 | 27 | 0.9000 | 0.5625 | 0.6923 | **0.3757** |
| `rule_only` | `overlap` | 0 | 3 | 4 | 37 | 0.0000 | 0.0000 | 0.0000 | — |
| `rule_only` | `multi` | 5 | 1 | 12 | 26 | 0.8333 | 0.2941 | 0.4348 | — |
| `llm_only` | `pre` | 16 | 8 | 0 | 20 | 0.6667 | 1.0000 | **0.8000** | **0.4889** |
| `llm_only` | `overlap` | 0 | 5 | 4 | 35 | 0.0000 | 0.0000 | 0.0000 | — |
| `llm_only` | `multi` | 15 | 13 | 2 | 14 | 0.5357 | 0.8824 | **0.6667** | — |
| `llm_with_context` | `pre` | 16 | 8 | 0 | 20 | 0.6667 | 1.0000 | 0.8000 | **0.5302** |
| `llm_with_context` | `overlap` | 0 | 4 | 4 | 36 | 0.0000 | 0.0000 | 0.0000 | — |
| `llm_with_context` | `multi` | 17 | 9 | 0 | 18 | 0.6538 | 1.0000 | 0.7907 | — |
| `hybrid` | `pre` | 16 | 19 | 0 | 9 | 0.4571 | 1.0000 | **0.6275** | **0.4781** |
| `hybrid` | `overlap` | 1 | 11 | 3 | 29 | 0.0833 | 0.2500 | **0.1250** | — |
| `hybrid` | `multi` | 15 | 12 | 2 | 15 | 0.5556 | 0.8824 | **0.6818** | — |

### Flagged Discrepancies in `paper/tables/tab6_sensitivity_and_posthoc.tex`
The four flagged values in `tab6_sensitivity_and_posthoc.tex` are confirmed errors:
1. `llm_only` `Pre F1`: reported `0.7805` -> actual **`0.8000`**
2. `llm_only` `Multi F1`: reported `0.6863` -> actual **`0.6667`**
3. `hybrid` `Pre F1`: reported `0.6400` -> actual **`0.6275`**
4. `hybrid` `Multi F1`: reported `0.6809` -> actual **`0.6818`** (and `Overlap F1 = 0.1250` was omitted from the table, which is required for `(0.6275 + 0.1250 + 0.6818) / 3 = 0.4781`).

---

## 2. Priority 2: Original Phase 10 Provenance Reconciliation

Verified directly from `eval/phase10_checkpoint.json` and `eval/phase10_common_evaluation.json`:
- **Total checkpoint entries:** `860` (`86` `rule_only` + `258` `llm_only` + `258` `llm_with_context` + `258` `hybrid`)
- **Successes:** `737` (`86` `rule_only`, `216` `llm_only`, `207` `llm_with_context`, `228` `hybrid`)
- **Deferred runs:** `123` (`0` `rule_only`, `42` `llm_only`, `51` `llm_with_context`, `30` `hybrid`), all recorded with `status = "deferred_oversized"`
- **Common population:** `N = 62` notebooks (`common_notebook_ids`)

---

## 3. Priority 3: AST Detector Ordering Audit

- **Finding:** `pipelineguardian/tools/leakage_detector.py` (`_find_split_line`, lines 32–36) uses `ast.walk(tree)` to find the first `train_test_split(...)` call. Because `ast.walk()` traverses breadth-first rather than in source-line order, a top-level `train_test_split()` on a later line is selected over an earlier `train_test_split()` nested inside a function or `if` block.
- **Regression test:** Created `tests/test_leakage_ast_ordering.py` (passes: `1 passed in 0.30s`), demonstrating `_find_split_line` returning line 4 instead of nested line 2.
- **Historical impact:** Frozen Phase 10 results are preserved unmodified; any future fix should be versioned separately.

---

## 4. Priority 4: McNemar Multiplicity Audit

Inspected `eval/run_statistical_evaluation.py`:
- **Planned vs. tested:** 5 planned architecture pairs $\times$ 3 categories = 15 planned comparisons (`p_holm_15`, `p_bh_fdr_15`); all 6 pairs $\times$ 3 categories = 18 total comparisons (`p_holm_18`, `p_bh_fdr_18`) belong to the same omnibus family.
- **Key multiplicity impact:** `llm_only` vs `llm_with_context` on `multi` has `p_raw = 0.0391`, but does **not** survive Holm-Bonferroni correction (`p_holm_15 = 0.4297`, `p_holm_18 = 0.4688`).
- **Surviving Holm-Bonferroni ($\alpha = 0.05$):** `rule_only` vs `hybrid` on `pre` (`p_raw = 0.0001`, `p_holm_15 = 0.0016`) and `llm_with_context` vs `hybrid` on `pre` (`p_raw < 0.0001`, `p_holm_15 < 0.0001`).

---

## 5. Priority 5: Code-to-Paper Methodology Mapping

| Component | Implementation File | Status |
|---|---|---|
| Leakage detector | `pipelineguardian/tools/leakage_detector.py` | Verified (`ast.walk` BFS ordering caveat documented) |
| Overlap detector | `pipelineguardian/tools/overlap_detector.py` | Verified |
| Multiple-testing detector | `pipelineguardian/tools/multitest_detector.py` | Verified |
| Context builder | `pipelineguardian/tools/context_builder.py` | Verified |
| Hybrid router | `pipelineguardian/tools/hybrid_router.py` | Verified |
| Benchmark runner | `eval/phase10_benchmark_runner.py` | Verified |
| Experiment config | `eval/experiment_config.yaml` | Verified (remains UNFROZEN in repo) |

---

## 6. Priority 6: Additional Offline Analyses

From `eval/phase10_checkpoint.json` on $N=62$:
- **3-run LLM unanimity ($N=62$):**
  - `llm_only`: `100.0%` (`62/62`) across all 3 categories (`pre`, `overlap`, `multi`).
  - `llm_with_context`: `96.77%` (`60/62`) on `pre`, `98.39%` (`61/62`) on `overlap`, `96.77%` (`60/62`) on `multi`.
  - `hybrid`: `100.0%` (`62/62`) on `pre`, `98.39%` (`61/62`) on `overlap`, `98.39%` (`61/62`) on `multi`.
- **Disputed LLM predictions sheet:** Generated `research_upgrade/disputed_llm_predictions.csv` (`48` notebook-category rows where `llm_only` or `llm_with_context` disagrees with binary ground truth).

---

## 7. Priority 7: Engineering & Reproducibility

- **Dependencies:** `scipy 1.17.0` and `httpx 0.28.1` are installed and importable in `C:\Python314\python.exe`.
- **Test suite:** `pytest -q` passed `263 passed in 56.76s` (plus `tests/test_leakage_ast_ordering.py`: `1 passed in 0.30s`).
- **Remaining limitations:** Missing original API token telemetry, absent real-world reproducibility corpus / Cohen's $\kappa$ from independent human annotators, UNFROZEN `eval/experiment_config.yaml`, and `tab6_sensitivity_and_posthoc.tex` requiring regeneration from `run_final_integrity_audit.py`.

---

## 8. Exact Reproduction Commands

```powershell
python research_upgrade/run_final_integrity_audit.py
Copy-Item research_upgrade\final_integrity_audit_data.json research_upgrade\final_integrity_audit_data_run1.json
python research_upgrade/run_final_integrity_audit.py
Get-FileHash research_upgrade\final_integrity_audit_data.json, research_upgrade\final_integrity_audit_data_run1.json
pytest -q
pytest tests/test_leakage_ast_ordering.py -q
```

Verified SHA-256 across both runs: `2BA8603DA967AEBF66F000D98605A7D2A6122474D043180F38FCCDEDF626A89C` (`IDENTICAL`).
