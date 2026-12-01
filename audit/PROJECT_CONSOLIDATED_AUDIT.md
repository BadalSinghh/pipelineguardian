# PipelineGuardian — Complete Repository Audit, Research Assessment & Project Consolidation

**Audit Date:** 2026-12-01  
**Authoritative Main Baseline Audited:** `origin/main` at commit `d150607` (*Merge pull request #6 from AkshatAnand007/teammate-3*)  
**Local Working Tree State Observed:** Checked out on branch `exp/learned-detector` at commit `5c3f54a` (1 local commit ahead of `origin/exp/learned-detector` `f3c18be`); local `main` is behind `origin/main` at `8eda13a`  
**Audit Scope:** Read-only repository, git history, architecture, frozen Phase 10 / statistical / reproducibility / validation artifacts, hybrid false-positive root-cause analysis, learned-detector assessment, cleanup audit, experiment-freeze audit, and Teammate 4 closure plan. No application code, model configurations, or frozen evaluation files were modified.

---

## 1. Executive Summary

PipelineGuardian is an ML experimentation auditor for `.ipynb` notebooks and `.py` scripts combining deterministic AST/regex static analysis, pandas-based dataset schema inspection, and conditional/comparative LLM auditing (`qwen/qwen3.8-27b` via Groq + LangChain).

### What We Have Actually Built (`origin/main` `d150607`)
1. **Production Product Path (`agent.py` → `api.py` / `cli.py` / `frontend/index.html`):** Runs `leakage_detector`, `reproducibility_checker`, `schema_inspector` (if CSV supplied), and `validation_strategy_reviewer` (only if schema signals trigger). **Crucially, `overlap_detector` and `multitest_detector` are NOT wired into `agent.py`, `api.py`, or `cli.py`**—they run only inside `conditions.py` (`run_audit()`).
2. **Four-Architecture Research Harness (`conditions.py`):** Implements `rule_only`, `llm_only`, `llm_with_context`, and `hybrid` (`hybrid_router.py`), evaluated on the Yang et al. (2022) notebook corpus (`eval/phase10_benchmark_runner.py`).
3. **Completed Research Evaluations on `origin/main`:**
   - **Yang Common Set ($N = 62$, 4 architectures × $K = 3$ LLM runs):** `llm_with_context` achieves the highest Macro-F1 (**0.4944**), followed by `llm_only` (**0.4411**), `hybrid` (**0.4174**), and `rule_only` (**0.3757**).
   - **Critical Finding on `hybrid` Preprocessing FPs:** `hybrid` suffered **32 preprocessing false positives** (Precision 0.3333 vs. 0.9000 for `rule_only`). Root-cause inspection proves this is **not** rule-triggered escalation noise; it is a **bug in `llm_context_auditor.py` and `hybrid_router.py`** where `categories_only=[OVERLAP, MULTI_TEST]` suppresses the preprocessing definition in the prompt header while still sending `fit_transform_call_sites` in the context block and `"preprocessing"` in the prompt footer/Pydantic schema, without filtering out returned `PREPROCESSING` findings.
   - **Statistical Significance (`eval/statistical_results.json`):** `llm_with_context` beats `llm_only` on Macro-F1 ($\Delta = +0.0533$, 95% bootstrap CI $[+0.0125, +0.1027]$, $p = 0.0218$). On `multi`, raw McNemar $p = 0.0391$ does **not** survive multiple-comparison correction ($p_{\text{Holm}} = 0.4297$, $p_{\text{BH}} = 0.1172$). The only differences surviving Holm correction at $\alpha = 0.05$ are `rule_only` and `llm_with_context` outperforming `hybrid` on `pre` accuracy due to `hybrid`'s 32 FPs.
   - **Curated Benchmarks:** Synthetic deterministic suite scores 1.0000 F1 across 40 fixtures (`eval/eval.py`, with a known ground-truth quirk on fixture 39); curated reproducibility benchmark (`N=20`, 23 observations) scores 1.0000 with inline pip helper or 0.9333 F1 with `reproducibility_checker.py` alone; curated validation-strategy benchmark (`N=11`) scores 10/11 (90.91%).
4. **Major Incomplete / Unfrozen Work:**
   - **Real-world reproducibility corpus (`eval/real_world_reproducibility/`) is empty (0 notebooks collected, no `annotator2_labels.json`, Cohen's kappa NOT COMPUTED).** Therefore, `eval/experiment_config.yaml` remains **UNFROZEN**.
   - **Teammate 4's Frontend & Engineering QA work remains:** `frontend/index.html` and `api.py` have integration gaps (missing `category`/`source` display, broken `12_group_leak_random_split.py` example without CSV, unhandled 500s on malformed `.ipynb`/`.py`, missing `scipy`/`httpx` in `requirements.txt`), and the local workspace has not synced `origin/main`.
5. **Learned-Detector Layer (`eval/learned_detector/`):** Retain strictly as a **separate exploratory research module (Option B)**—do **not** integrate into production. On `origin/main` (v1/v2), RF scores **0.0000 F1** on Yang ($N=57$) due to TF-IDF shortcuts. Even in unmerged local v3 (`5c3f54a`), structural RF scores **0.5641 F1**, underperforming both `rule_only` (**0.6667 F1**) and a simple regex heuristic (**0.5714 F1**).

---

## 2. Current Repository State

### 2.1 Git Topology & Workspace Synchronization Issue
A critical operational discrepancy was identified immediately upon inspection:
- **Remote `origin/main` (`d150607`):** Contains all merged PRs (#1 through #6), including Teammates 1, 2, and 3.
- **Local `main` (`8eda13a`):** Stale by 4 merged PRs (#3, #4, #5, #6).
- **Local Checked-Out Branch (`exp/learned-detector` at `5c3f54a`):** 1 local commit ahead of `origin/exp/learned-detector` (`f3c18be`), containing unmerged **v3** learned-detector code, 720 generated scripts under `eval/learned_detector/data_v3/examples/`, and untracked viva-guide scripts (`generate_viva_guide.py`, `build_guide_docx.py`, `viva prep guide.docx`), plus an empty directory `New folder/`.

| Branch / Ref | Commit Hash | Date | Contents / Status |
|---|---|---|---|
| `origin/main` | `d150607` | 2026-09-14 / PRs merged later | **Authoritative main** (PRs #1–#6 merged) |
| `main` (local) | `8eda13a` | 2026-09-14 | **Stale** (pre-PR #3/#4/#5/#6) |
| `origin/exp/learned-detector` | `f3c18be` | 2026-10-10 | Merged into `origin/main` via PR #3 (`35bae40`) |
| `HEAD` (`exp/learned-detector`) | `5c3f54a` | 2026-10-19 | **Unmerged** v3 learned detector + 720 `data_v3` scripts |
| Tag `rule-engine-frozen` | `ae2a9bd` | 2026-09-14 | Historical rule-engine tag prior to Phase 10 |

### 2.2 Local vs. `origin/main` Artifact Visibility
- Present on `origin/main` (`d150607`) **but absent in the local working tree** (`exp/learned-detector`): all Teammate 1 (`phase10_*`, `eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb`, `pytest.ini`, `scan_yang_prompts.py`), Teammate 2 (`eval/statistical_results*`, `eval/reproducibility_benchmark_*`, `tests/test_statistics_reproducibility.py`), and Teammate 3 (`docs/submission/*`, `eval/rubrics/ground_truth_audit_report.md`, `eval/real_world_reproducibility/agreement_*`, `teammate3_contribution_report.md`, `tm3_inspection_report.md`) files.
- Present in the local filesystem (gitignored, untracked): `.env` (contains live `GROQ_API_KEY`, never committed to git history), `eval/yang_corpus/notebooks/` (99 `.ipynb` files), `eval/yang_corpus/notebooks.zip` (41.9 MB), `eval/learned_detector/checkpoints/*.joblib|*.pt`, `eval/learned_detector/venv/`, `venv/`, and untracked viva-guide files.

### 2.3 Test Suite Verification
- **`origin/main` documented run ([test_run_output.txt](../docs/submission/test_run_output.txt)):** **237 passed, 0 failed** (10 deprecation warnings from Starlette/FastAPI `asyncio.iscoroutinefunction` and `anyio.abc.BlockingPortal`).
- **Local working tree (`exp/learned-detector` `5c3f54a`):** Ran `.\venv\Scripts\python.exe -m pytest tests/ -q` during this audit → **138 passed in 18.20s** (does not include the 99 new tests added in PRs #4, #5, #6).

---

## 3. Complete System Architecture

PipelineGuardian exposes two distinct orchestration paths that share core tools but differ in active detectors:
1. **Production App (`agent.py`):** Used by FastAPI (`api.py`), CLI (`cli.py`), and `frontend/index.html`.
2. **Research Harness (`conditions.py`):** Used by `eval/yang_eval.py` and `eval/phase10_benchmark_runner.py`.

### Component Inventory (`origin/main` `d150607`)

| Component | File Path | Purpose / Mechanism | Maturity | Integrated in App? | Used in Main Research Eval? |
|---|---|---|---|---|---|
| **Notebook & Script Ingestion** | [notebook_parser.py](../pipelineguardian/tools/notebook_parser.py) | Parses `.ipynb` (via `nbformat`, sorted by `execution_count`, unexecuted appended, `!`/`%`/`?`/`get_ipython(` commented) or `.py` into `ParsedSource(source, line_to_cell)`. | Implemented & tested | Yes | Yes |
| **Shared Schema** | [models.py](../pipelineguardian/models.py) | Pydantic `Issue` (mandatory `category`, `source`, `severity`, `confidence`, `message`, `evidence`, `suggested_fix`) and `AuditReport` (no aggregate score). | Implemented & tested | Yes | Yes |
| **LLM Config** | [llm_config.py](../pipelineguardian/llm_config.py) | Central config: `LLM_MODEL = "qwen/qwen3.8-27b"`, `LLM_PROVIDER = "groq"`, `LLM_TEMPERATURE = 0`, `LLM_MAX_TOKENS = 1500`, `LLM_RUNS_PER_NOTEBOOK = 3`, `PROMPT_VERSION = "v1"`, `MODEL_CHANGE_LOG`. | Implemented | Yes | Yes |
| **Preprocessing Leakage Rules** | [leakage_detector.py](../pipelineguardian/tools/leakage_detector.py) | AST rules: (1) `scaler_fit_before_split` (`FIT_CLASSES` `.fit`/`.fit_transform` line < first `train_test_split` line), (2) `fillna_uses_full_dataset_stat`, (3) `target_column_in_feature_list` (emitted as `Category.OTHER`, excluded from Yang `pre`). | Implemented & tested | Yes | Yes |
| **Reproducibility Rules** | [reproducibility_checker.py](../pipelineguardian/tools/reproducibility_checker.py) | AST/string rules: `missing_random_state` (`NEEDS_RANDOM_STATE`; skips `KFold`/`StratifiedKFold` unless `shuffle=True`), `missing_seed_torch`, `missing_seed_numpy` (supports `default_rng`), `missing_seed_python_random`, `missing_requirements_file` / `unpinned_requirements` (requires `project_dir`). | Implemented & tested | Yes (except `project_dir` is `None` in API) | Separate benchmark (`N=20`), not Yang |
| **Overlap Rules** | [overlap_detector.py](../pipelineguardian/tools/overlap_detector.py) | Check A: `no_split_before_fit_eval` (no split call anywhere + `.fit(v)` before `.score`/`.predict`/`.evaluate(v)`). Check B: `group_unaware_split` (requires `SchemaSignals`). | Implemented & tested | **No** (omitted from `agent.py`) | Yes |
| **Multi-Test Rules** | [multitest_detector.py](../pipelineguardian/tools/multitest_detector.py) | `repeated_test_evaluation`: odd unpacked vars of `train_test_split()` passed to `.score`/`.predict`/`.evaluate` on `> 1` distinct model variable names. Note: docstring claims `has_cv_selection` guard, **not actually present in code**. | Implemented & tested | **No** (omitted from `agent.py`) | Yes |
| **Schema Inspector** | [schema_inspector.py](../pipelineguardian/tools/schema_inspector.py) | Pandas heuristics emitting `SchemaSignals` (`timestamp_columns`, `group_columns` with uniqueness < 0.98, `imbalance` < 10%). | Implemented & tested | Yes (when CSV provided) | Only via `context_builder` (with `df=None` in Yang) |
| **Validation Strategy LLM** | [validation_strategy_reviewer.py](../pipelineguardian/tools/validation_strategy_reviewer.py) | Conditionally invoked when `signals.has_trigger` is True; structured output `ValidationJudgment` (`is_appropriate`, `reasoning`, `suggested_fix`). | Implemented & tested | Yes (when CSV + trigger) | Separate benchmark (`N=11`), not Yang (`df=None`) |
| **NotebookContext Builder** | [context_builder.py](../pipelineguardian/tools/context_builder.py) | Local AST walk (enforced import-ban from rule detectors) extracting `split_call_lines`, `fit_transform_call_sites`, plus schema signals. | Implemented & tested | **No** | Yes (`llm_with_context`, `hybrid`) |
| **LLM-Only Auditor** | [llm_only_auditor.py](../pipelineguardian/tools/llm_only_auditor.py) | Raw source + raw schema → `LLMAuditResult`. | Implemented & tested | **No** | Yes (`llm_only`) |
| **LLM-Context Auditor** | [llm_context_auditor.py](../pipelineguardian/tools/llm_context_auditor.py) | `NotebookContext` block + source → `LLMAuditResult`. Supports `categories_only` (buggy filtering; see §9). | Implemented & tested (bug in `categories_only`) | **No** | Yes (`llm_with_context`, `hybrid`) |
| **Hybrid Router** | [hybrid_router.py](../pipelineguardian/tools/hybrid_router.py) | Trusts `PREPROCESSING` & `REPRODUCIBILITY` rules; keeps `OVERLAP` & `MULTI_TEST` rules **and** escalates to `llm_context_auditor(categories_only=[OVERLAP, MULTI_TEST])`; gates `VALIDATION_STRATEGY`. | Implemented & tested (bug in filtering) | **No** | Yes (`hybrid`) |
| **Condition Dispatcher** | [conditions.py](../pipelineguardian/conditions.py) | `run_audit(source_path, condition, ...)` for all 4 research conditions. | Implemented & tested | **No** | Yes |
| **Production Agent** | [agent.py](../pipelineguardian/agent.py) | `audit()` runs `leakage_detector`, `reproducibility_checker`, `schema_inspector`, conditional `validation_strategy_reviewer`. | Implemented & tested | Yes | No (subsumed in `conditions.py`) |
| **FastAPI Backend** | [api.py](../pipelineguardian/api.py) | `GET /health` and `POST /audit` (multipart `.ipynb`/`.py` + optional CSV + `target_col`) calling `agent.audit()`. | Implemented & tested | Yes | No |
| **CLI** | [cli.py](../pipelineguardian/cli.py) | `python -m pipelineguardian.cli audit ...` (`--data`, `--target`, `--project-dir`, `--json`), exit codes 0 / 1 (high issue) / 2 (error). | Implemented & tested | Yes | No |
| **Frontend UI** | [frontend/index.html](../frontend/index.html) | Single-page Vanilla HTML/CSS/JS app calling Render API (`https://pipelineguardian-api.onrender.com`) or localhost dev URL. | Implemented (no automated UI tests; gaps in §13) | Yes | No |
| **Learned Detectors** | `eval/learned_detector/` | TF-IDF+LR, RF+TF-IDF, GIN (merged v1/v2 on `origin/main`); Structural-only RF/LR v3 (unmerged `5c3f54a`). | Experimental only | **No** | Separate ablation only |

---

## 4. Teammate Contribution and Merged PR Summary

| PR / Branch | Author | Merge Commit (`origin/main`) | Date | Actual Scope Delivered |
|---|---|---|---|---|
| **Baseline + PR #1 & #2** | `arushiiii18` (Arushi Sagar) | `58ed3e6`..`8eda13a` | Jul–Sep 2026 | Core detectors, `agent.py`, `api.py`, `cli.py`, `frontend/index.html`, 4-architecture harness (`ae2a9bd`), 40 synthetic fixtures (`b52a2f4`), Yang ground-truth CSVs, `qwen/qwen3.8-27b` swap (`dc1eba2`), initial flawed Sep 14 `llm_only` run (`8eda13a`). |
| **PR #3** (`exp/learned-detector`) | `arushiiii18` (Arushi Sagar) | `35bae40` (`f3c18be`) | Merged from `f3c18be` | Learned preprocessing leakage detector v1/v2 (`baseline_logreg`, `baseline_rf`, `gnn_gin`), `notebook_adapter` v1.0.0, synthetic robustness checks, Yang v2 evaluation (RF F1 = 0.0000). *Note: v3 (`5c3f54a`) is NOT merged into `main`.* |
| **PR #4** (`research/common-set-architectures-study`) | `ArchyMittal` (Teammate 1) | `36def7d` (`9009f30`) | Phase 10 | Failure-safe `phase10_benchmark_runner.py`, secret redaction, `nb_334` non-destructive repair, 86-notebook manifest (`phase9_manifest.json`), 860-record checkpoint (`phase10_checkpoint.json`), 792-line call log, $N=62$ common evaluation (`phase10_common_evaluation.json`), 10 reports/handover docs, runner & guard tests. |
| **PR #5** (`eval/statistics-reproducibility`) | `arnav-gupta-303` (Teammate 2) | `1f4bde2` (`e7eb5a7`) | Post-Phase 10 | `eval/run_statistical_evaluation.py` (verifying 18 McNemar tests + Holm-Bonferroni & BH-FDR corrections + zero-discordant edge cases), `eval/run_reproducibility_benchmark.py` (scoring 20 cases / 23 checks + rubric gap audit), reports, and `tests/test_statistics_reproducibility.py`. |
| **PR #6** (`teammate-3`) | `AkshatAnand007` (Teammate 3) | `d150607` (`f93d520`) | Oct 2026 | Rubric v1.1 updates (`eval/rubrics/*.md`), `ground_truth_audit_report.md`, `ingest_real_world.py` v3 & `compute_agreement.py` flags, `agreement_results.json`/`summary.txt` (`NOT RUN`), `validation_benchmark/results_latest.json` (10/11), `llm_config.py` `MODEL_CHANGE_LOG`, `docs/submission/*`, 72+ unit tests. |
| **Remaining (Teammate 4)** | Pending | — | — | Frontend polish & integration fixes, backend malformed-input/error hardening, dependency audit (`requirements.txt`), clean-install & live API/CLI QA. |

---

## 5. Implemented versus Experimental Features

| Feature / Artifact | Status | Evidence |
|---|---|---|
| Deterministic AST checks (`leakage_detector`, `reproducibility_checker`, `overlap_detector`, `multitest_detector`) | **Implemented & Tested** | Core modules + unit tests + `eval/eval.py` (40/40 fixtures). |
| Schema signals (`schema_inspector`) & Conditional LLM validation review (`validation_strategy_reviewer`) | **Implemented & Tested** | `agent.py`, `test_schema_inspector.py`, `test_validation_strategy_reviewer.py`, `results_latest.json` (10/11). |
| 4-Architecture research comparison harness (`conditions.py`, `context_builder`, `llm_only_auditor`, `llm_context_auditor`, `hybrid_router`) | **Implemented (Research Only)** | Tested offline; executed on Yang corpus in Phase 10. Not exposed in `api.py`/`cli.py`. |
| FastAPI (`api.py`), CLI (`cli.py`), Vanilla JS Frontend (`frontend/index.html`) | **Implemented (Gaps Exist)** | Tested (`test_api.py`, `test_cli.py`); lacks `overlap`/`multitest` wiring and error/UX hardening (§13). |
| Real-world reproducibility corpus & inter-rater agreement | **Framework Ready / Unpopulated** | `eval/real_world_reproducibility/ground_truth.json` has `notebooks: {}` (0 notebooks); `annotator2_labels.json` absent; agreement `NOT RUN`. |
| Inline `# !pip install` dependency pinning detection | **Benchmark-Only Workaround** | `run_reproducibility_benchmark.py` uses `custom_inline_pip_check`; `reproducibility_checker.py` only inspects `requirements.txt` on disk when `project_dir` is given. |
| Learned detectors (`eval/learned_detector/`) | **Experimental / Isolated** | v1/v2 merged in `eval/learned_detector/` (0.0000 F1 on Yang); v3 unmerged on `exp/learned-detector` (`5c3f54a`, 0.5641 F1 on Yang). Zero integration with `pipelineguardian/`. |
| Cross-provider LLM ablation (AWS Bedrock / 32k+ context models) | **Not Implemented / Excluded** | Explicitly closed out in `phase10_handover_package.md`. |

---

## 6. Final Research Methodology

### 6.1 Yang Corpus & Population Filtering Flow
1. **Upstream Source:** 100 Python/Jupyter notebooks and ground-truth labels (`eval/yang_corpus/ground_truth/ground-truth.csv`, Yang et al., ESEC/FSE 2022) covering three leakage columns: `pre` (Preprocessing), `overlap` (Data Overlap), and `multi` (Multi-Test). The `model` column is an applicability flag (65 `Y*`, 35 `N*`), never scored as a leakage category.
2. **Ground-Truth Binarization in Phase 10:** `binarize(v) = v.strip().upper().startswith("Y")`. Both `"N*"` and blank cells (`34` blank rows in `pre`/`overlap`/`multi`) map to `False` in `yang_eval.py` and `phase10_benchmark_runner.py`.
3. **Pre-Benchmark Exclusions (14 notebooks):** 13 AST syntax-error notebooks + 1 oversized file (`2021-09-02/nb_1449.py`, 51,329 chars > 28,000 limit) → **86-notebook eligible manifest** (`eval/phase9_manifest.json`).
4. **Non-Destructive Repair (`nb_334.py`):** Original malformed JSON at `eval/yang_corpus/notebooks/2021-09-09-nb_334.ipynb` is untouched; `resolve_notebook_path()` routes `nb_334` to `eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb`.
5. **Runtime Token Deferrals (24 of 86 notebooks):** Under Groq's on-demand limits (**7,000 ITPM** preflight estimate at 3.0 chars/token, and **1,000 OTPM** HTTP 429 limit), 24 notebooks had $\ge 1$ deferred run across the 3 LLM architectures. Any notebook without 3/3 successful runs in a condition is excluded from that condition's score.
6. **Common Scored Intersection ($N = 62$):** Exact intersection of notebooks validly scored across all four architectures (`1` run for `rule_only`, `3`-run majority vote $\ge 2/3$ for LLM conditions). **860 total checkpoint records** (`86×1 + 86×3×3 = 860`): **737 `success`**, **123 `deferred_oversized`**, **0 `failed`**.

### 6.2 Model & Provider Configuration
- **Model:** `qwen/qwen3.8-27b` via `groq` (`ChatGroq`), `temperature = 0`, `max_tokens = 1500`, `runs_per_notebook = 3`, `prompt_version = "v1"`, `context_schema_version = "v1"`, `PACING_DELAY_SEC = 25`.
- *Note on `df=None`:* Yang notebooks lack attached CSV datasets, so `schema_inspector`, `overlap_detector` Check B (`group_unaware_split`), and `validation_strategy_reviewer` never fired during Phase 10.

### 6.3 Dedicated Sub-Benchmarks
- **Synthetic Deterministic Corpus (`eval/eval.py`):** 40 `.py` fixtures (`eval/expected.json`).
- **Curated Reproducibility Benchmark (`eval/reproducibility_benchmark/ground_truth.json`):** 20 synthetic cases (8 positive controls, 12 negative controls; 23 check-level observations across 5 sub-checks).
- **Curated Validation-Strategy Benchmark (`eval/validation_benchmark/ground_truth.json`):** 11 handcrafted cases covering timestamp (4), group (3), imbalance (3), and no-signal gate abstention (1).

---

## 7. Consolidated Evaluation Results

### 7.1 Primary Yang Common-Set Comparison ($N = 62$, Authoritative: `eval/phase10_common_evaluation.json`)
Ground-truth positive counts in $N = 62$: **`pre` = 16** (46 neg), **`overlap` = 4** (58 neg), **`multi` = 17** (45 neg).

| Architecture | Macro-F1 | `pre` (P / R / F1) | `pre` (TP/FP/FN/TN) | `overlap` (P / R / F1) | `overlap` (TP/FP/FN/TN) | `multi` (P / R / F1) | `multi` (TP/FP/FN/TN) |
|---|---:|---|---|---|---|---|---|
| **`rule_only`** | **0.3757** | 0.9000 / 0.5625 / **0.6923** | 9 / 1 / 7 / 45 | 0.0000 / 0.0000 / **0.0000** | 0 / 4 / 4 / 54 | 0.8333 / 0.2941 / **0.4348** | 5 / 1 / 12 / 44 |
| **`llm_only`** | **0.4411** | 0.5517 / 1.0000 / **0.7111** | 16 / 13 / 0 / 33 | 0.0000 / 0.0000 / **0.0000** | 0 / 6 / 4 / 52 | 0.4688 / 0.8824 / **0.6122** | 15 / 17 / 2 / 28 |
| **`llm_with_context`** | **0.4944** | 0.5926 / 1.0000 / **0.7442** | 16 / 11 / 0 / 35 | 0.0000 / 0.0000 / **0.0000** | 0 / 4 / 4 / 54 | 0.5862 / 1.0000 / **0.7391** | 17 / 12 / 0 / 33 |
| **`hybrid`** | **0.4174** | 0.3333 / 1.0000 / **0.5000** | 16 / 32 / 0 / 14 | 0.0625 / 0.2500 / **0.1000** | 1 / 15 / 3 / 43 | 0.5172 / 0.8824 / **0.6522** | 15 / 14 / 2 / 31 |

### 7.2 Unconstrained Per-Architecture Populations (`eval/phase10_full_benchmark_results.json`)
*Not valid for head-to-head comparison due to differing $N$; included for completeness and cross-check against `phase10_publication_tables.md` (which contains discrepancies noted in §15).*

| Architecture | Scored $N$ | Macro-F1 (Majority) | Run-to-Run Macro-F1 Mean ± Std | `pre` F1 (TP/FP/FN/TN) | `overlap` F1 (TP/FP/FN/TN) | `multi` F1 (TP/FP/FN/TN) |
|---|---:|---:|---|---|---|---|
| `rule_only` | 86 | **0.4080** | 0.4080 ± 0.0000 | 0.6250 (10/3/9/64) | 0.1667 (1/4/6/75) | 0.4324 (8/1/20/57) |
| `llm_only` | 65 | **0.4548** | 0.4548 ± 0.0000 | 0.7347 (18/13/0/34) | 0.0000 (0/7/5/53) | 0.6296 (17/18/2/28) |
| `llm_with_context` | 63 | **0.4982** | 0.4933 ± 0.0083 | 0.7556 (17/11/0/35) | 0.0000 (0/4/4/55) | 0.7391 (17/12/0/34) |
| `hybrid` | 74 | **0.4283** | 0.4296 ± 0.0019 | 0.5000 (18/36/0/20) | 0.0952 (1/15/4/54) | 0.6897 (20/16/2/36) |

*Note on obsolete Sep 14 results:* `eval/yang_results_llm_only.json` (`Macro-F1 = 0.0513`, $N=100$) was produced when `yang_eval.py` silently caught API exceptions/rate-limits and returned `False` for all failed calls (`llm_call_log.jsonl` shows only 3 notebooks had actual calls). It is superseded by Phase 10.

### 7.3 Dedicated Sub-Benchmarks

| Benchmark | Source Artifact | $N$ | Overall Result | Caveats / Notes |
|---|---|---|---|---|
| **Synthetic Deterministic Suite** | [eval/results.md](../eval/results.md) | 40 files | P=1.0, R=1.0, F1=1.0 (TP=21, FP=0, FN=0) | Controlled fixtures; fixture 39 (`39_multitest_clean_validation_test.py`) expects `repeated_test_evaluation` despite being a train/val/test split (§11). |
| **Reproducibility (with inline pip)** | [reproducibility_benchmark_results.json](../eval/reproducibility_benchmark_results.json) | 20 cases (23 obs) | P=1.0, R=1.0, F1=1.0 (23/23) | Uses custom inline `# !pip` check for `rep_16`. |
| **Reproducibility (project detector only)** | [reproducibility_benchmark_results.json](../eval/reproducibility_benchmark_results.json) | 20 cases (23 obs) | P=1.0, R=0.875, F1=0.9333 (TP=7, FN=1) | `reproducibility_checker.py` misses `rep_16_pip_install_unpinned`. |
| **Validation Strategy (LLM)** | [validation_benchmark/results_latest.json](../eval/validation_benchmark/results_latest.json) | 11 cases | Accuracy = **90.91%** (10/11); TP=3, FP=1, FN=0, TN=7 | `val_04_timestamp_irrelevant_metadata` is FP (`qwen/qwen3.8-27b`, Oct 18, 2026); `val_11` abstained by gate (`TN`); `prompt_hash` unknown. |
| **Real-World Reproducibility & Agreement** | [agreement_results.json](../eval/real_world_reproducibility/agreement_results.json) | 0 | **NOT RUN** | 0 notebooks collected; `annotator2_labels.json` absent; Kappa not computed. |

---

## 8. Statistical Findings

Verified directly from [eval/statistical_results.json](../eval/statistical_results.json) and [eval/phase10_common_evaluation.json](../eval/phase10_common_evaluation.json) ($N = 62$, exact binomial McNemar tests + $B = 5{,}000$ paired bootstrap for $\Delta\text{Macro-F1}$):

### 8.1 Paired Bootstrap $\Delta\text{Macro-F1}$ ($N = 62$)
| Comparison | $\Delta\text{Macro-F1}$ | 95% Bootstrap CI | $p$-value |
|---|---:|---|---:|
| `llm_with_context` − `llm_only` | **+0.0533** | **[+0.0125, +0.1027]** | **0.0218** |
| `llm_with_context` − `rule_only` | +0.1187 | [-0.0043, +0.2523] | 0.0722 |
| `llm_only` − `rule_only` | +0.0654 | [-0.0585, +0.2024] | 0.3232 |
| `hybrid` − `rule_only` | +0.0417 | [-0.1063, +0.1975] | 0.5902 |
| `hybrid` − `llm_only` | -0.0237 | [-0.0967, +0.0547] | 0.5708 |
| `hybrid` − `llm_with_context` | -0.0770 | [-0.1541, +0.0135] | 0.0726 |

### 8.2 McNemar Tests with Multiplicity Corrections (All 18 Pairwise Category Tests)
*`p_Holm (15)` / `p_BH (15)` apply across the 5 primary pairs; `(18)` applies across all 6 pairs (`eval/statistical_results.json`).*

| Pair (A vs B) | Category | $n_{00}/n_{01}/n_{10}/n_{11}$ | $\chi^2_{\text{cc}}$ | $p_{\text{raw}}$ | $p_{\text{Holm}}$ (15 / 18) | $p_{\text{BH}}$ (15 / 18) | Significant after Holm? |
|---|---|---|---:|---:|---|---|---|
| `rule_only` vs `llm_only` | `pre` / `overlap` / `multi` | 1/7/12/42 \| 6/2/4/50 \| 3/10/16/33 | 0.84 \| 0.17 \| 0.96 | 0.359 \| 0.688 \| 0.327 | 1.000 \| 1.000 \| 1.000 | 0.674 \| 0.859 \| 0.674 | No |
| `rule_only` vs `llm_with_context` | `pre` / `overlap` / `multi` | 1/7/10/44 \| 5/3/3/51 \| 0/13/12/37 | 0.24 \| 0.00 \| 0.00 | 0.629 \| 1.000 \| 1.000 | 1.000 \| 1.000 \| 1.000 | 0.859 \| 1.000 \| 1.000 | No |
| `llm_only` vs `llm_with_context` | `pre` | 7/6/4/45 | 0.1000 | 0.7539 | 1.0000 / 1.0000 | 0.8699 / 0.8921 | No |
| `llm_only` vs `llm_with_context` | `overlap` | 7/3/1/51 | 0.2500 | 0.6250 | 1.0000 / 1.0000 | 0.8594 / 0.8654 | No |
| `llm_only` vs `llm_with_context` | `multi` | 11/8/1/42 | 4.0000 | **0.0391** | 0.4297 / 0.4688 | 0.1172 / 0.1004 | **No** (raw only) |
| `rule_only` vs `hybrid` | `pre` | 1/7/31/23 | 13.9211 | **0.0001** | **0.0016** / **0.0018** | **0.0009** / **0.0007** | **Yes** (`rule_only` better) |
| `rule_only` vs `hybrid` | `overlap` | 7/1/11/43 | 6.7500 | **0.0063** | 0.0825 / 0.0879 | **0.0238** / **0.0188** | BH only (`rule_only` higher acc) |
| `rule_only` vs `hybrid` | `multi` | 3/10/13/36 | 0.1739 | 0.6776 | 1.0000 / 1.0000 | 0.8594 / 0.8654 | No |
| `llm_with_context` vs `hybrid` | `pre` | 11/0/21/30 | 19.0476 | **<0.0001** (`9.54e-7`) | **0.0000** / **0.0000** | **0.0000** / **0.0000** | **Yes** (`llm_with_context` better) |
| `llm_with_context` vs `hybrid` | `overlap` | 7/1/11/43 | 6.7500 | **0.0063** | 0.0825 / 0.0879 | **0.0238** / **0.0188** | BH only (`llm_with_context` higher acc) |
| `llm_with_context` vs `hybrid` | `multi` | 9/3/7/43 | 0.9000 | 0.3438 | 1.0000 / 1.0000 | 0.6737 / 0.6875 | No |
| `llm_only` vs `hybrid` *(extra)* | `pre` | 13/0/19/30 | 17.0526 | **<0.0001** (`3.81e-6`) | — / **0.0001** | — / **0.0000** | **Yes** (`llm_only` better) |
| `llm_only` vs `hybrid` *(extra)* | `overlap` | 9/1/9/43 | 4.9000 | 0.0215 | — / 0.2793 | — / 0.0645 | No |
| `llm_only` vs `hybrid` *(extra)* | `multi` | 13/6/3/40 | 0.4444 | 0.5078 | — / 1.0000 | — / 0.8250 | No |

*Note:* `mcnemar_test()` in `eval/yang_eval.py` rounds `p_value` to 4 decimal places (`round(p_value, 4)`), printing `0.0` in raw JSON for `9.54e-7` and `3.81e-6`; always report as $p < 0.0001$.

---

## 9. Hybrid False-Positive Analysis

In $N = 62$, `hybrid` produced **32 FPs on `pre`** (vs. **1** for `rule_only`, **11** for `llm_with_context`, **13** for `llm_only`) and **15 FPs on `overlap`** (vs. **4** for `rule_only`, **4** for `llm_with_context`). Inspection of [hybrid_router.py](../pipelineguardian/tools/hybrid_router.py), [llm_context_auditor.py](../pipelineguardian/tools/llm_context_auditor.py), [phase10_benchmark_runner.py](../eval/phase10_benchmark_runner.py), and `eval/phase10_checkpoint.json` establishes the exact mechanism:

### 9.1 Answers to the Specific Investigation Questions
1. **What triggers escalation?** Escalation is **unconditional**, not rule-triggered. `run_hybrid()` always calls `llm_context_auditor.run(pset, context, llm=llm, categories_only=[Category.OVERLAP, Category.MULTI_TEST])` regardless of whether deterministic rules flagged anything.
2. **Does a rule flag automatically become a positive prediction?** **Yes.** `trusted = leakage_detector.run(pset) + reproducibility_checker.run(pset, project_dir)` and `escalated = overlap_detector... + multitest_detector...` are appended directly to `issues`. Across all 62 common notebooks, `rule_only=True` resulted in `hybrid=True` 100% of the time (`0` cases where `rule_only=True` and `hybrid=False`).
3. **Does the LLM confirm or reject deterministic findings?** **No.** Both deterministic and LLM issues are unconditionally concatenated (`issues += escalated; issues += llm_findings`). The LLM cannot suppress a rule finding.
4. **How are predictions combined and counted?** In `phase10_benchmark_runner.py:273–274`, `pred[col] = any(i.category == cat.value for i in report.issues)` for `col in {"pre", "overlap", "multi"}`, across 3 runs with majority vote (`votes.count(True) > 1`).
5. **Are preprocessing/routing flags confused with final predictions?** **No**—`phase10_benchmark_runner.py` counts `Issue.category == "preprocessing"` objects emitted inside `report.issues`. (Nor did `target_column_in_feature_list` contribute, since it emits `Category.OTHER`.)
6. **Where did the 32 `pre` FPs come from?** Across the 62 common notebooks:
   - `hybrid` voted `pre = True` on **48 / 62** notebooks, and **all 48 voted `(True, True, True)` unanimously across 3 runs** (only 14 voted `(False, False, False)`).
   - Every `rule_only` `pre` positive (`9 TP + 1 FP = 10`) was kept, contributing **1 FP**.
   - On the remaining 52 notebooks where `rule_only` predicted `pre = False`, `hybrid` predicted `pre = True` on **38 notebooks** (**7 TP + 31 FP**), including **15 negative notebooks** (e.g., `nb_2442.py`, `nb_773.py`) where **ALL THREE** of `rule_only`, `llm_only`, and `llm_with_context` predicted `pre = False`!

### 9.2 Exact Code Root Cause (Two-Part Bug)
1. **Missing Output Filtering (`llm_context_auditor.py` & `hybrid_router.py`):**
   - `LLMFinding.category` (`llm_only_auditor.py:30`) allows any `Category` enum value (`preprocessing`, `overlap`, `multi_test`, `reproducibility`, `validation_strategy`, `other`).
   - `llm_context_auditor.run(..., categories_only=[OVERLAP, MULTI_TEST])` (`llm_context_auditor.py:139–152`) converts **every** returned `LLMFinding` into an `Issue` **without checking `finding.category in categories_only`**.
   - `hybrid_router.run_hybrid()` (`hybrid_router.py:81–83`) stamps `f.source = IssueSource.HYBRID` on all returned findings and appends them directly to `issues` without filtering out `Category.PREPROCESSING`.
2. **Contradictory Prompt Construction (`llm_context_auditor._build_prompt()`):**
   - `_build_category_list([OVERLAP, MULTI_TEST])` removes `1. Preprocessing leakage` and `4. Reproducibility issues` from the top numbered list.
   - **However**, `_build_context_block(context)` (`llm_context_auditor.py:55–64`) **still injects** `fit()/fit_transform() calls on scaler/encoder/imputer-like objects`, AND the prompt footer (`llm_context_auditor.py:102–106`) **still instructs**: *"report: category (one of preprocessing / overlap / multi_test / reproducibility)"*!
   - By removing the strict definition of `Preprocessing leakage` from the top list while leaving `"preprocessing"` in both the footer instruction and JSON schema alongside `fit_transform_call_sites`, `qwen/qwen3.8-27b` lost the boundary on what constitutes valid preprocessing vs. leakage and emitted `category="preprocessing"` on 48/62 notebooks (77.4%, up from 27/62 = 43.5% in `llm_with_context`), and similarly over-predicted `overlap` (15 FPs vs. 4 in `llm_with_context`).

*Note:* This directly invalidates the explanation currently drafted in `eval/phase10_paper_integration.md` §5 Finding 5, which inaccurately attributed the FPs to rule-triggered escalation. Do **not** patch `hybrid_router.py` and claim Phase 10 was run with the fix; either report this as an honest architectural/implementation finding or clearly disclose it as a frozen-protocol bug.

---

## 10. Learned-Detector Assessment and Recommendation

### 10.1 Current Implementation & Version Divergence
- **On `origin/main` (PR #3, `f3c18be`):** Only **v1/v2** exists (`eval/learned_detector/src/baseline_logreg.py`, `baseline_rf.py`, `gnn_model.py`, `notebook_adapter.py`). Covers **only** `PREPROCESSING` leakage. Not imported anywhere in `pipelineguardian/`.
- **On unmerged local `exp/learned-detector` (`5c3f54a`):** Adds **v3** (`generator_v3.py`, `features_v3.py`, `train_v3.py`, `run_tuning_v3.py`, `run_yang_evaluation_v3.py`) and 720 scripts in `data_v3/examples/`.

### 10.2 Dataset, Splits, Shortcuts, and External Results
1. **Dataset Generation & Verification:**
   - v1/v2: 30 synthetic base pipelines × 24 mutations = 720 candidates → 551 oracle-verified (`448` train/val in `base_01`–`24`, `103` held-out in `base_25`–`30`), 169 rejected/inconclusive.
   - v3: 30 lexically-neutral bases × 24 mutations = 720 candidates → 488 verified (`398` train/val, `90` held-out), 232 rejected.
2. **Train/Test Splits:** `GroupKFold(n_splits=5)` by `base_id` (`overlap_count = 0`) plus held-out base pipelines (`25`–`30`). Properly avoids template-level split leakage on synthetic data.
3. **Shortcut Learning & Domain Shift:**
   - **v1/v2:** Synthetic test Macro-F1 = `1.0000` (RF), `0.9108` (LR), `0.8505` (GIN). However, `confound_checks.md` proved **76.3% of RF importance was TF-IDF** (`tfidf_leakage` 13.2% appeared in 360/360 positive synthetic scripts and **0/57** Yang notebooks!). On Yang ($N=57$, excluding 12 dev IDs, `nb_334`, and blank GT rows), v2 RF predicted **all-negative (F1 = 0.0000, TP = 0)**.
   - **v3 (unmerged):** Removed TF-IDF, using 20 structural AST/regex features (`features_v3.py`). Synthetic GroupKFold CV = `1.0000` F1 (`398` saturated), 20 hand-crafted OOD probes = 90% RF / 85% LR (failing post-split `fit(test)` `P06` and function-wrapped `N06`), and leave-one-mutation-family-out on `Concat-and-Fit` = **0.0000 F1 (0/13)**.
   - **v3 External Yang Results ($N = 57$):**
     - **Rule-Only Baseline:** P = **0.8333**, R = 0.5556, **F1 = 0.6667**, Acc = **0.8246** (TP=10, FP=2, FN=8, TN=37)
     - **Regex Heuristic (from v2):** P = 0.4516, R = 0.7778, **F1 = 0.5714**, Acc = 0.6316 (TP=14, FP=17, FN=4, TN=22)
     - **RF V3 (unmerged):** P = 0.5238, R = 0.6111, **F1 = 0.5641**, Acc = 0.7018, ROC-AUC = 0.7350 (TP=11, FP=10, FN=7, TN=29)
     - **LR V3 (unmerged):** P = 0.3400, R = 0.9444, **F1 = 0.5000**, Acc = 0.4035, ROC-AUC = 0.6738 (TP=17, FP=33, FN=1, TN=6)
4. **GIN Contribution:** Plain-PyTorch 2-layer GIN (`gnn_model.py`, RTX 2050 CUDA) achieved synthetic test Macro-F1 = `0.8505` (5-seed `0.8155 ± 0.0759`), below v1 RF (`1.0000`), failed `columntransformer_fit_before_split` (`0.0` acc), was never ported to v3, and was never evaluated on Yang.

### 10.3 Evaluation of Options A, B, C & Recommendation
- **Option A (Integrate into Core PipelineGuardian):** **Strongly Reject.** RF V3 (0.5641 F1) is strictly worse than existing deterministic `rule_only` (0.6667 F1, 10 FP vs. 2 FP) and even a regex baseline (0.5714 F1); v3 is unmerged; learned models lack line/cell evidence required by `Issue`; and integration pulls `scikit-learn`/`torch` bloat into production.
- **Option B (Retain as Separate Exploratory Research Module):** **RECOMMENDED.** Keeps `eval/learned_detector/` strictly isolated from the 4-architecture main system and production runtime, while preserving the empirical negative/diagnostic story (why TF-IDF shortcuts collapsed to 0.0000 on Yang, how structural AST features recovered 0.5641 F1 in v3, and why deterministic AST rules remain superior in precision and explainability)—and satisfies MSE-2 ML training/tuning rubric evidence if needed for university viva.
- **Option C (Exclude Entirely):** Viable only for a pure IEEE paper focusing tightly on the 4 architectures (Rule vs. LLM vs. Context vs. Hybrid), since including a weak 0.5641 F1 learned baseline in the main paper table dilutes the paper's narrative. Even if excluded from the main IEEE paper, keeping it archived in `eval/learned_detector/` as an exploratory appendix/branch is cleaner than deleting evidence.

---

## 11. Dataset and Ground-Truth Limitations

1. **Non-Random Length-Biased Exclusion in Yang ($86 \to 62$):** 24 of 86 eligible notebooks were excluded from the primary $N=62$ common set due to Groq 7,000 ITPM / 1,000 OTPM limits. Findings apply strictly to small/medium notebooks ($\lesssim 7,000$ estimated tokens).
2. **Ground-Truth Blank Binarization Divergence (`ground-truth.csv`):** 34 of 100 rows in `ground-truth.csv` have blank `pre`/`overlap`/`multi` cells (corresponding to non-modeling notebooks where `model == N`). Phase 10 (`yang_eval.py`, `phase10_benchmark_runner.py`) binarizes blanks to `False`, whereas `eval/learned_detector` excluded 30 blank rows as unlabeled (+ 12 `task2_dev_ids.txt` + `nb_334` = $N=57$).
3. **Extreme `overlap` Sparsity:** Only 4 positive `overlap` notebooks exist in $N = 62$ (6.5% prevalence), making `overlap` F1/McNemar estimates high-variance.
4. **Static Analysis Without Runtime CSVs in Yang:** `df=None` for all Yang runs, disabling `schema_inspector`, `overlap_detector` Check B, and `validation_strategy_reviewer`.
5. **Real-World Reproducibility Corpus Unpopulated:** `eval/real_world_reproducibility/ground_truth.json` has **0** notebooks; `annotator2_labels.json` does **not exist**; **Cohen's kappa has NOT been computed**.
6. **Small Curated Benchmarks & Fixture 39 Quirk:** `reproducibility_benchmark` ($N=20$) and `validation_benchmark` ($N=11$) are small synthetic suites (do not support real-world generalization claims). Moreover, `eval/synthetic_notebooks/39_multitest_clean_validation_test.py` actually implements a clean train/val/test split, yet `eval/expected.json` expects `repeated_test_evaluation` because `multitest_detector.py` flags any unpacked `train_test_split` variable (`X_val`) evaluated by $>1$ model and lacks the CV guard mentioned in its docstring.

---

## 12. Repository Cleanup Recommendations

*No files have been deleted or modified during this audit. All actions below are recommendations.*

| Path | Category / Issue | Risk / References | Recommended Action |
|---|---|---|---|
| `New folder/` (local) | Empty untracked directory | None | **Safe to delete** locally. |
| `generate_viva_guide.py`, `build_guide_docx.py`, `viva prep guide.docx` (local untracked) | Personal MSE-1/2 viva prep artifacts; should not be committed to `main` | Independent of codebase | **Archive outside repo** (or keep untracked/gitignored locally; do not commit to `main`). |
| `eval/phase10_oversized_inputs/` (`phase10_report.md`, `oversized_only.json`, etc.) | Stale Oct 14 pre-Phase-10 inventory claiming 0 oversized inputs under 32,768 tokens | Referenced only in historical context | **Archive/Retain** with a deprecation note in README; do not cite as final Phase 10 deferral count. |
| `eval/yang_results.json`, `eval/yang_results.md`, `eval/yang_results_llm_only.json` | Obsolete Sep 14 results (`0.0513` Macro-F1 from caught exceptions) | `yang_results_rule_only.json` IS still read by `eval/learned_detector/src/run_yang_evaluation_v2.py` & `v3.py`! | **Retain** (especially `yang_results_rule_only.json` which learned_detector reads), mark `yang_results_llm_only.json` superseded. |
| `eval/learned_detector/data_v3/examples/` (`exp/learned-detector` `5c3f54a`) | 720 generated `.py` files committed to git because `.gitignore` only ignores `data/examples/` | `train_v3.py` / `data_v3/manifest.json` | **Do not merge into `main`**; keep isolated on `exp/learned-detector` (or regenerate via `generator_v3.py`). |
| `teammate3_contribution_report.md`, `tm3_inspection_report.md` (root on `origin/main`) | Teammate 3 session handoff reports cluttering repo root | Informational only | **Archive** into `docs/` (or retain as-is until post-exam cleanup). |
| `docs/submission/` (`screenshots/*.png`, `test_run_output.txt`) | Submission evidence from Oct 2026 | Referenced by nothing in code | **Retain** (or update `test_run_output.txt` after final QA). |
| `eval/yang_corpus/notebooks.zip` (local untracked, 41.9 MB) | Large zip archive next to extracted `notebooks/` | Gitignored? Check `.gitignore` (`notebooks/` is ignored, **`notebooks.zip` is NOT in `.gitignore`!**) | **Delete zip or add `*.zip` to `.gitignore`** so it is never accidentally committed. |
| `scan_yang_prompts.py` (root on `origin/main`) | One-off prompt length scanner script | None | **Retain or move to `eval/`**; harmless. |
| `eval/phase10_checkpoint.json`, `eval/phase10_common_evaluation.json`, `eval/phase10_llm_call_log.jsonl`, `eval/statistical_results.json`, `eval/yang_corpus/ground_truth/*`, `eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb` | Core frozen research evidence | Authoritative deliverables + `test_phase10_resume_guard.py` | **STRICTLY RETAIN & DO NOT MODIFY.** |

---

## 13. Frontend and QA Work Remaining (Teammate 4 Scope)

### Essential End-Semester Requirements (Prioritized)
1. **Sync Workspace & Verify Clean Install + Dependencies:**
   - Pull `origin/main` (`d150607`) into local `main` and base Teammate 4's branch on it (leaving `exp/learned-detector` separate).
   - Add missing `scipy` (hard-imported by `eval/run_statistical_evaluation.py`) and `httpx` (required by FastAPI `TestClient` in `tests/test_api.py`) to `requirements.txt`. Verify clean-venv `pip install -r requirements.txt` and `pytest tests/ -q` (**237+ passing**).
2. **Backend Error & Malformed Input Hardening (`pipelineguardian/api.py`):**
   - Currently, uploading a corrupt `.ipynb` (`NotJSONError`), non-UTF8 `.py` (`UnicodeDecodeError`), Python syntax-error `.py` (`SyntaxError` in `ast.parse`), or `source_file.filename is None` returns an **unhandled 500 Internal Server Error**. Catch parse/encoding/syntax errors and return HTTP `400`/`422` with clear JSON error messages; catch LLM/Groq runtime errors cleanly (or degrade gracefully with a warning if LLM fails when `schema_inspector` triggers).
   - Add case-insensitive extension check (`.ipynb`, `.py`) and optional `GET /` root route returning API info (avoiding 404 on backend root).
   - Decide explicitly (with Project Lead) whether `agent.audit()` / `api.py` / `cli.py` should also run `overlap_detector` & `multitest_detector` (which currently only run in `conditions.py`!). Note: `README.md` currently documents CLI/API without overlap/multi-test, OR if added, update `README.md` and `tests/test_agent.py`/`test_api.py`.
3. **Frontend Integration & Finding Presentation Fixes (`frontend/index.html`):**
   - **Fix broken "Group split issue" example button:** Clicking `12_group_leak_random_split.py` clears `dataInput`, so `schema_inspector` never runs and the audit returns **0 issues**! Either attach/load a companion sample CSV (`17_group_data.csv` / generated blob) or replace that button with an example that triggers deterministic findings (e.g., `07_missing_random_state.py` or `03_fillna_leak.py`).
   - **Fix missing `.badge.confidence` CSS class** on the sample preview card (`frontend/index.html:240`), and display **`issue.category`** and **`issue.source`** on rendered finding cards so deterministic vs. inferred and category distinctions are clear.
   - **Escape `tools_run` / `tools_skipped`** via `escapeHtml(...)` in `renderReport()` and handle network timeouts / 422 / 500 errors cleanly.
   - **Verify live Vercel + Render deployment** (check Render backend has `GROQ_API_KEY` configured and matches `origin/main`).
4. **Update Stale Documentation (`README.md`):**
   - Fix `20 fixtures` / `TP=9` → `40 fixtures` / `TP=21`; fix `Llama 3.3 70B` in `## Stack` → `Qwen 3.8 27B` (`qwen/qwen3.8-27b`); accurately document production (`agent.py`) vs. research (`conditions.py`) scope.

### Optional Polish (Only If Time Remains)
- Filter/group findings by severity or category in `frontend/index.html`.
- Mobile-responsive padding/layout audit on `< 640px` viewports and keyboard accessibility test for dropzones.
- Add unit tests in `tests/test_api.py` for malformed `.ipynb`, syntax-error `.py`, CSV upload + `target_col`, and `nbformat` edge cases.

---

## 14. Experiment Freeze Status

- **`eval/experiment_config.yaml` Status:** **`UNFROZEN`** (`git_commit_at_freeze: "TBD"`, `freeze_date: "TBD"`).
- **What IS Practically Frozen (Immutable Historical Runs):**
  1. **Phase 10 Yang Benchmark (`N=86` manifest, `N=62` common set, 860 checkpoint records):** Executed between Oct 10–Nov 2026 under `qwen/qwen3.8-27b`, `temperature=0`, `prompt_version=v1`, `context_schema_version=v1`. Protected by `tests/test_phase10_resume_guard.py` (860-record + SHA-256 guard).
  2. **Deterministic Rule Engine & Curated Benchmarks:** `eval/expected.json` (40 fixtures), `eval/reproducibility_benchmark/ground_truth.json` (20 cases), `eval/validation_benchmark/ground_truth.json` (11 cases) + `results_latest.json` (executed 2026-10-18).
  3. **Statistical Evaluation (`eval/statistical_results.json`)** derived strictly offline from `eval/phase10_common_evaluation.json`.
- **What Remains Unfrozen / Incomplete:**
  - `eval/experiment_config.yaml` checklist items **#6 (real-world corpus collection + dual annotation)**, **#7 (Cohen's kappa computation)**, **#8 (`git_commit_at_freeze`)**, and **#9 (`experiment-frozen` git tag)**.
- **What Can Be Formally Frozen Without New Experiments:**
  - We can freeze the **Phase 10 Yang study + curated benchmarks** at their exact `origin/main` commit hashes (`d150607` / `9009f30`) in documentation, **provided we explicitly disclose** that (a) the real-world reproducibility corpus & inter-rater agreement were NOT executed, (b) `prompt_hash` for `results_latest.json` was not recorded at run time, and (c) `hybrid_router.py` had the `categories_only` filtering bug during Phase 10. Do **not** backdate `freeze_date` or mark checklist items 6–7 complete.

---

## 15. Risks and Unresolved Discrepancies

Cross-checking raw JSONs, checkpoints, and Markdown reports revealed **7 concrete discrepancies** that must be corrected in paper/viva materials:

1. **Discrepancy 1 — `phase10_common_evaluation_report.md` §5 Notebook Roster vs. `phase10_common_evaluation.json`:**
   - The `.md` report's 62-notebook roster lists **11 IDs** (`2021-09-12/nb_3025.py`, `nb_3053.py`, `nb_1583.py`, `nb_3583.py`, `nb_660.py`, `2021-09-16/nb_1449.py`, `nb_1551.py`, `nb_1834.py`, `nb_210.py`, `nb_2109.py`, `nb_71.py`) that **do not exist** in `phase10_checkpoint.json` or `phase10_common_evaluation.json`.
   - *Authoritative source:* `eval/phase10_common_evaluation.json` (`common_notebook_ids`).
2. **Discrepancy 2 — `phase10_validation_report.md` §4.1 Success/Deferred Counts vs. `phase10_checkpoint.json`:**
   - `phase10_validation_report.md` lists `llm_only` 228/30, `llm_with_context` 222/36, `hybrid` 201/57.
   - *Authoritative source:* `phase10_checkpoint.json` & `phase10_corpus_reconciliation_report.md` give `llm_only` **216/42** (`65` 3/3 scored, `9` all-deferred, `12` partial), `llm_with_context` **207/51** (`63` 3/3 scored, `10` all-deferred, `13` partial), `hybrid` **228/30** (`74` 3/3 scored, `8` all-deferred, `4` partial).
3. **Discrepancy 3 — `phase10_publication_tables.md` Table 5 vs. `phase10_full_benchmark_results.json`:**
   - Markdown Table 5 reports Macro-F1 `0.4080` / `0.4460` / `0.4908` / `0.4300`; LaTeX Table 5 right below it reports `Rule-Only = 0.3340` (`pre` 0.6667, `overlap` 0.0000, `multi` 0.3571).
   - *Authoritative source:* `eval/phase10_full_benchmark_results.json` gives `rule_only` **0.4080**, `llm_only` **0.4548**, `llm_with_context` **0.4982**, `hybrid` **0.4283**. (Meanwhile, Table 1–3 for $N=62$ DO match `phase10_common_evaluation.json`.)
4. **Discrepancy 4 — Model Name Contradictions Across Docs:**
   - `llm_config.py` / `phase10_checkpoint.json` / `experiment_config.yaml`: **`qwen/qwen3.8-27b`**.
   - `phase10_paper_integration.md` §6.3: `"Qwen 2.5 Coder 32B via Groq"`; `phase10_handover_package.md`: `"Qwen 32B"`; `README.md` §Stack: `"Llama 3.3 70B"`.
   - *Needs manual verification:* Confirm whether Groq mapped `qwen/qwen3.8-27b` as the exact model string (proven in `phase10_llm_call_log.jsonl`) and standardize all paper/README text to `qwen/qwen3.8-27b`.
5. **Discrepancy 5 — `phase10_paper_integration.md` Hybrid FP Explanation vs. Actual Code:**
   - Paper text blames rule-triggered escalation; code proves unconditional escalation + missing `categories_only` output filtering + contradictory prompt footer.
6. **Discrepancy 6 — `phase10_handover_package.md` Stale `788` Action Item & Wrong GT Path:**
   - Claims `test_phase10_resume_guard.py` fails on `788` (already updated to `860` in commit `9009f30`), and cites `eval/ground-truth.csv` instead of `eval/yang_corpus/ground_truth/ground-truth.csv`.
7. **Discrepancy 7 — `multitest_detector.py` Docstring & Fixture 39:**
   - Docstring mentions `has_cv_selection` guard (absent in code); `39_multitest_clean_validation_test.py` is a clean validation/test split labeled positive in `expected.json`.

---

## 16. Prioritized Project Closure Plan

### Phase A: Immediate Synchronization & Hygiene (Day 1)
1. **Sync Local Git:** Check out `main`, pull `origin/main` (`d150607`), verify `pytest tests/ -q` passes **237/237**. Keep `exp/learned-detector` (`5c3f54a`) unmerged as a supplementary research branch (or isolate v3 reports only if needed for MSE-2).
2. **Repo Hygiene:** Add `*.zip` to `.gitignore` (or remove `eval/yang_corpus/notebooks.zip`), delete empty `New folder/`, move personal viva scripts outside the repo.

### Phase B: Teammate 4 Engineering & Frontend QA (Days 2–4)
3. **Fix `requirements.txt` & Clean-Install Check:** Add `scipy` and `httpx` (matching installed versions), test fresh venv install + `pytest` + `eval.eval` + `eval.run_statistical_evaluation` + `eval.run_reproducibility_benchmark`.
4. **Harden `api.py`:** Return 400/422 on invalid `.ipynb`/`.py`/non-UTF8/missing filename and clean 502/503 or graceful message if Groq API fails; add `GET /` health/info response; add API tests for malformed inputs.
5. **Fix `frontend/index.html`:** Fix `12_group_leak_random_split.py` example (either bundle/attach companion CSV or swap button to a self-contained deterministic example), add `.badge.confidence` CSS, display `category` & `source` badges, escape `tools_run`/`tools_skipped`, verify live Render + Vercel deployment.
6. **Update `README.md`:** Fix fixture count (`40`), `TP=21`, `Stack` model (`qwen/qwen3.8-27b`), and clarify production (`agent.py`) vs. research (`conditions.py`) tools.

### Phase C: Paper & Freeze Reconciliation (Days 5–6, Zero New LLM Runs Needed)
7. **Fix Paper Draft Discrepancies Before Submission:** Use `phase10_common_evaluation.json` ($N=62$) and `statistical_results.json` as sole authoritative sources; replace Table 5 if unconstrained results are included; correct model name to `qwen/qwen3.8-27b` and token limits to `7,000 ITPM / 1,000 OTPM`; replace Finding 5's inaccurate hybrid explanation with the verified `categories_only` filtering/prompt root cause.
8. **Honest Scope Disclosure:** Explicitly disclose `experiment_config.yaml` as `UNFROZEN` due to uncollected real-world reproducibility corpus (`0` notebooks, no Cohen's kappa), non-random 24-notebook token deferral, and `ground-truth.csv` blank-as-False binarization.

---

## Key Executive Takeaways

### Five Most Important Issues to Resolve
1. **Local vs. `origin/main` desynchronization:** Local `main` is 4 PRs behind `origin/main`, and `HEAD` is on unmerged `exp/learned-detector` (`5c3f54a`).
2. **Frontend/API integration & malformed-input gaps (Teammate 4):** Broken `"Group split issue"` example button without CSV, missing `category`/`source` UI badges, unhandled 500s in `api.py` on corrupt/syntax-error uploads, and missing `scipy`/`httpx` in `requirements.txt`.
3. **Paper & report discrepancies against frozen JSONs:** Fix Table 5 (`phase10_publication_tables.md`), the 11 wrong IDs in `phase10_common_evaluation_report.md` §5, swapped run counts in `phase10_validation_report.md`, and model-name contradictions (`qwen/qwen3.8-27b` vs `Qwen 2.5 Coder 32B` / `Llama 3.3 70B`).
4. **Inaccurate Hybrid FP narrative in paper draft:** `phase10_paper_integration.md` gives the wrong cause for the 32 `pre` FPs; update the text to reflect the actual `categories_only` filtering/prompt bug without altering frozen Phase 10 data.
5. **Uncollected real-world reproducibility corpus / `UNFROZEN` status:** Either explicitly scope the final submission to the frozen Phase 10 Yang study + curated benchmarks (disclosing `0` real-world reproducibility notebooks and no Cohen's kappa) or collect/dual-label 40–60 notebooks before claiming real-world reproducibility validation.

### Five Things You Should Absolutely Avoid Changing
1. **Do NOT alter or rerun `eval/phase10_checkpoint.json` or `eval/phase10_common_evaluation.json`:** The 860 records and $N=62$ common set are reproducible, rate-limit-costly, and guarded by SHA-256 tests.
2. **Do NOT silently patch `hybrid_router.py` / `llm_context_auditor.py` and pretend Phase 10 ran on the patched code:** Any fix for `categories_only` filtering belongs to post-Phase-10 engineering (or v2), clearly separated from frozen Phase 10 results.
3. **Do NOT merge or integrate `eval/learned_detector/` into `pipelineguardian/`:** It degrades precision/F1 (`0.5641` vs `0.6667` for `rule_only`) and adds heavy ML dependencies without line-level explainability.
4. **Do NOT fabricate or estimate Cohen's kappa or real-world reproducibility numbers:** Keep `agreement_results.json` honest (`NOT RUN`) unless genuine blind second-annotator labels are collected.
5. **Do NOT touch `eval/yang_corpus/notebooks/2021-09-09-nb_334.ipynb` or `eval/yang_corpus/ground_truth/*`:** Preserve raw upstream data untouched; keep using `eval/yang_corpus/repairs/`.

### Realistic Minimum-Effort Closure Plan
1. Pull `origin/main` into local `main`; keep `exp/learned-detector` separate (Option B).
2. Complete Teammate 4's essential fixes only (`requirements.txt` + `api.py` 400/422 error handling + `frontend/index.html` example button & badge fixes + `README.md` sync) and verify `pytest` passes 100% + live Render/Vercel smoke test works.
3. Align the IEEE paper draft strictly to `phase10_common_evaluation.json`, `statistical_results.json`, `reproducibility_benchmark_results.json`, and `validation_benchmark/results_latest.json`, explicitly disclosing the unfrozen real-world corpus, non-random token deferrals, and hybrid `categories_only` bug.

### Final Recommendation on the Learned-Detector Layer
**Option B — Retain `eval/learned_detector/` strictly as a separate exploratory research module, decoupled from the production app and reported separately (or as an ablation/appendix) from the four main architectures.** It cannot beat `rule_only` on Yang ($0.5641$ vs. $0.6667$ F1), but its rigorous negative-result arc (v1/v2 TF-IDF shortcut collapse $\to$ v3 structural recovery $\to$ domain-shift ceiling vs. deterministic AST rules) provides strong scientific justification for why PipelineGuardian relies on deterministic AST rules rather than black-box ML classifiers.
