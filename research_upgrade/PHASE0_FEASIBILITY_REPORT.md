# Phase 0 — Repository & Evidence Feasibility Report

**Date:** 2026-12-03  
**Git State:** Branch `main` at `0171fdb` (synced with `origin/main`). Untracked local-only items: `paper/`, `build_guide_docx.py`, `generate_viva_guide.py`, `viva prep guide.docx`, `eval/yang_corpus/notebooks.zip`. Zero tracked modifications.

---

## 1. Artifact & Schema Audit

### 1.1 Phase 10 Checkpoint (`eval/phase10_checkpoint.json`)
- **Total Records:** **860** (`rule_only`: 86, `llm_only`: 258, `llm_with_context`: 258, `hybrid`: 258).
- **Success Record Keys:** `attempts`, `condition`, `latency_s`, `model`, `nb_id`, `predictions` (`{"pre": bool, "overlap": bool, "multi": bool}`), `prompt_version`, `provider`, `run_index`, `status`, `timestamp`.
- **Deferred Record Keys:** Same plus `error`, `error_category`, `error_type`, `reason`.
- **Critical Finding:** `eval/phase10_checkpoint.json` does **not** store per-finding `Issue` objects, `LLMFinding` text, `source` tags, or evidence strings (`has_issues = False`). It stores **boolean per-category predictions per run** only.

### 1.2 LLM Call Log (`eval/phase10_llm_call_log.jsonl`)
- **Total Lines:** **792** (`651` `success`, `123` `deferred_oversized`, `18` `failed` retries; 774 unique keys).
- **Keys:** `condition`, `error`, `error_category`, `error_type`, `latency_s`, `model`, `notebook`, `reason`, `run_index`, `status`, `timestamp`.
- **Missing Telemetry:** Prompt/completion/total token counts and cost headers were **not** logged.

### 1.3 Ground-Truth CSVs (`eval/yang_corpus/ground_truth/`)
- **`ground-truth.csv` (100 rows):** Columns `['nb', 'model', 'pre', 'overlap', 'multi', '', None]`.
  - Cross-tabulation of `model` vs. blank leakage cells:
    - `model == Y*` (65 rows): **0** blank rows in `pre`, `overlap`, or `multi` (all 65 explicitly labeled `Y*` or `N*`).
    - `model == N*` (35 rows): **34** rows have **all three** (`pre`, `overlap`, `multi`) **blank**; 1 row has non-blank labels.
  - **Conclusion:** Blank entries represent **unlabeled / not-applicable notebooks** (`model == N*`), **not** verified negative labels. Mapping blanks to `False` (as Phase 10 did) introduces **18** `model == N*` blank rows into the $N=62$ common set (**27** into $N=86$).
- **`manual-labels.csv` (100 rows):** Same schema; differs from `ground-truth.csv` on 10 rows.
- **`analysis-result.csv` (94 rows):** Upstream Yang et al. static-analyzer output (`['', 'nb', 'msg', 'model', 'pre', 'overlap', 'multi']`).

### 1.4 Paper Tables & Figures (`paper/`)
- All 5 LaTeX tables (`paper/tables/tab1..5.tex`) and 3 figures (`paper/figures/fig1..3.{pdf,png}`) match `eval/phase10_common_evaluation.json`, `eval/phase10_full_benchmark_results.json`, and `eval/statistical_results.json` identically.
- **Script Reproducibility Note:** `.\venv\Scripts\python.exe -m eval.run_statistical_evaluation` currently fails in `venv` because `scipy` is not installed in `venv` (nor pinned in `requirements.txt`). New `research_upgrade/` scripts should include pure-Python exact-binomial fallbacks (matching `eval/yang_eval.py`) so they execute cleanly in `venv`.

---

## 2. Feasibility Classification by Phase

| Phase | Feasibility | API Calls? | Human Effort? | Notes / Caveats |
|---|---|---|---|---|
| **Phase 1: Ground-Truth Sensitivity** | **FEASIBLE NOW** | 0 | 0 | Exclude the 34 blank/`model=N*` rows; recompute all 4 conditions on the **$N = 44$** labeled common subset (out of 59 labeled in $N=86$). |
| **Phase 2: Human Annotation & Kappa** | **PROTOCOL READY NOW** | 0 | **Yes (2 annotators)** | Rubric, protocol, and blind template can be generated immediately; Cohen's kappa cannot be computed until independent human labels are returned. |
| **Phase 3: Post-Hoc Hybrid-Filtered** | **FEASIBLE NOW (Category-Level)** | 0 | 0 | Checkpoint lacks per-finding `Issue` objects, **but** `rule_only` `pre` is deterministic (`10/10` subset of `hybrid` `pre`) and `overlap`/`multi` are independent. Exact category-level reconstruction (`pre = rule_only.pre`, `overlap = hybrid.overlap`, `multi = hybrid.multi`) is valid (preview Macro-$F_1 = 0.4815$ on $N=62$) if explicitly labeled post-hoc. |
| **Phase 4: Yang Static Analyzer** | **FEASIBLE (Timeboxed 3h)** | 0 | Low | `analysis-result.csv` already exists in `eval/yang_corpus/ground_truth/`; we should verify the upstream Yang et al. (ASE '22) tool repo/license and check whether `analysis-result.csv` or a local run can be mapped to $N=62$. |
| **Phase 5: Statistical Strengthening** | **FEASIBLE NOW** | 0 | 0 | Holm-Bonferroni on 6 bootstrap contrasts, 95% Clopper-Pearson CIs for precision/recall, and Micro-F1 can all be computed offline from `phase10_common_evaluation.json`. |
| **Phase 6: Cost & Token Telemetry** | **CODE PREP NOW / RUN GATED** | **~40 calls (GATED)** | 0 | Can inspect LangChain/Groq `response_metadata` / `usage_metadata` and prepare telemetry + 20-notebook $K=1$ proposal without making any API calls until approved. |
| **Phase 7: Reproducibility & Freeze** | **FEASIBLE NOW** | 0 | 0 | Dated Phase 10 snapshot, SHA-256 manifest, and Zenodo/artifact-readiness checklist (without modifying `eval/experiment_config.yaml` historical status or uploading to Zenodo). |
| **Phase 8: Related Work Expansion** | **FEASIBLE NOW** | 0 | 0 | Expand verified BibTeX/verification table from 10 to 20–25 peer-reviewed sources. |
| **Phase 9: Paper Revision Plan** | **FEASIBLE AFTER PHASES 1–8** | 0 | 0 | Synthesize `research_upgrade/PAPER_REVISION_PLAN.md` once all new analyses are verified. |

---

## 3. Proposed Implementation Plan

1. **Offline Analytical Phases First (Phases 1, 3, 5, 7 — 0 API calls):**
   - Implement reproducible scripts under `research_upgrade/ground_truth_sensitivity/`, `research_upgrade/hybrid_filtered/`, and `research_upgrade/statistics/` using pure-Python exact math where needed so `venv` runs them cleanly.
   - Generate dated Phase 10 artifact SHA-256 manifest and readiness checklist under `research_upgrade/reproducibility/`.
2. **Annotation & Baseline Prep (Phases 2 & 4 — 0 API calls):**
   - Author `research_upgrade/annotation/ANNOTATION_RUBRIC.md`, `ANNOTATION_PROTOCOL.md`, and blind templates for 2 annotators.
   - Timebox Phase 4 investigation of Yang et al.'s static analyzer (`analysis-result.csv` + official repo).
3. **Telemetry Design & Approval-Gated Proposal (Phase 6 — 0 API calls until approved):**
   - Prepare telemetry wrapper design and 40-call ($K=1$, 20 notebooks) proposal for user approval.
4. **Related Work & Revision Plan (Phases 8 & 9):**
   - Verify 20–25 academic citations and produce `research_upgrade/PAPER_REVISION_PLAN.md`.
