# PipelineGuardian — Consolidated Project Review

**Baseline Audited:** `main` (`origin/main` at `d150607`, synced 2026-12-01)  
**Detailed Audit Archive:** [audit/DISCREPANCY_RESOLUTION_REPORT.md](audit/DISCREPANCY_RESOLUTION_REPORT.md) | [audit/PHASE10_SOURCE_OF_TRUTH.md](audit/PHASE10_SOURCE_OF_TRUTH.md) | [audit/PAPER_CORRECTION_CHECKLIST.md](audit/PAPER_CORRECTION_CHECKLIST.md)

This document is the single authoritative technical and research review of **PipelineGuardian**. All architectural descriptions, metric tables, and status claims are reconciled directly against the source code and frozen evaluation JSON/CSV artifacts on `main`. Where an earlier report conflicted with the underlying data, the reconciled ground truth is used and the discrepancy is explicitly noted.

---

## 1. Problem & Research Motivation

Machine learning pipelines frequently contain methodological defects that execute without raising syntax or runtime exceptions while silently invalidating experimental results—such as fitting scalers or imputers before `train_test_split`, evaluating multiple candidate models on the same held-out test variable, omitting random seeds, or applying random splits to time-ordered or entity-grouped datasets.

PipelineGuardian investigates two linked goals:
1. **Practical Engineering Auditing:** Providing an evidence-backed, explainable `.ipynb` / `.py` auditor (`cli.py`, `api.py`, `frontend/index.html`) without fabricating composite "quality scores."
2. **Comparative Research Study:** Empirically comparing deterministic AST/regex rules (`rule_only`), raw LLM auditing (`llm_only`), fact-augmented contextual LLM auditing (`llm_with_context`), and conditional/selective routing (`hybrid`) on the Yang et al. (2022) benchmark corpus.

---

## 2. System Architecture: Production vs. Research-Only Components

PipelineGuardian shares core tool modules across **two distinct orchestration paths**. Conflating these paths was a major source of stale documentation; their exact boundaries on `main` are itemized below.

### 2.1 Production Application Path (`agent.py` → `cli.py` / `api.py` / `frontend/index.html`)

| Component | Path | What It Does | Production Status |
|---|---|---|---|
| **Notebook/Script Parser** | [pipelineguardian/tools/notebook_parser.py](pipelineguardian/tools/notebook_parser.py) | Loads `.ipynb` (`nbformat`, sorted by `execution_count`, unexecuted cells appended, IPython magics/shell lines commented) or `.py` into `ParsedSource(source, line_to_cell)`. | **In Production** |
| **Typed Output Schema** | [pipelineguardian/models.py](pipelineguardian/models.py) | Pydantic `Issue` (`check_name`, `category`, `source`, `severity`, `confidence` [`deterministic` \| `inferred`], `message`, `evidence`, `line`, `cell`, `suggested_fix`) and `AuditReport`. | **In Production** |
| **LLM Configuration** | [pipelineguardian/llm_config.py](pipelineguardian/llm_config.py) | Centralizes `LLM_MODEL = "qwen/qwen3.8-27b"`, `LLM_PROVIDER = "groq"`, `LLM_TEMPERATURE = 0`, `LLM_MAX_TOKENS = 1500`, `LLM_RUNS_PER_NOTEBOOK = 3`, `PROMPT_VERSION = "v1"`, `CONTEXT_SCHEMA_VERSION = "v1"`. | **In Production & Research** |
| **Preprocessing Leakage Detector** | [pipelineguardian/tools/leakage_detector.py](pipelineguardian/tools/leakage_detector.py) | Deterministic AST checks: `scaler_fit_before_split`, `fillna_uses_full_dataset_stat`, and `target_column_in_feature_list` (emitted as `Category.OTHER`). Uses line-number ordering on execution-ordered cells (no dataflow graph). | **In Production** |
| **Reproducibility Checker** | [pipelineguardian/tools/reproducibility_checker.py](pipelineguardian/tools/reproducibility_checker.py) | Deterministic checks: `missing_random_state` (skips `KFold`/`StratifiedKFold` unless `shuffle=True`), `missing_seed_torch`, `missing_seed_numpy` (supports `default_rng`), `missing_seed_python_random`, and `requirements.txt` pins when `--project-dir` is passed. *(Note: `api.py` passes `project_dir=None`, so dependency pinning does not run via API/web uploads.)* | **In Production** |
| **Schema Inspector** | [pipelineguardian/tools/schema_inspector.py](pipelineguardian/tools/schema_inspector.py) | Pandas-based signal extractor (`timestamp_columns`, repeated `group_columns` with uniqueness < 0.98, target `imbalance` < 10%) emitting `SchemaSignals` (never emits `Issue`s directly). Runs only if a CSV `df` is supplied. | **In Production (optional CSV)** |
| **Validation-Strategy Reviewer** | [pipelineguardian/tools/validation_strategy_reviewer.py](pipelineguardian/tools/validation_strategy_reviewer.py) | Conditional LLM check (`ValidationJudgment` via `qwen/qwen3.8-27b`) invoked by `agent.audit()` **only when `signals.has_trigger` is `True`**. | **In Production (conditional)** |
| **Agent, CLI, FastAPI, Web UI** | [agent.py](pipelineguardian/agent.py), [cli.py](pipelineguardian/cli.py), [api.py](pipelineguardian/api.py), [frontend/index.html](frontend/index.html) | CLI (`exit 0` clean, `exit 1` high issue, `exit 2` execution error), FastAPI (`GET /health`, `POST /audit`), and static single-page UI (Vercel → Render). | **In Production (QA pending, §7)** |

### 2.2 Research-Only Harness (`conditions.py`) & Exploratory Modules

| Component | Path | What It Does | Status |
|---|---|---|---|
| **Overlap Detector** | [pipelineguardian/tools/overlap_detector.py](pipelineguardian/tools/overlap_detector.py) | Check A (`no_split_before_fit_eval`) and Check B (`group_unaware_split`, requires `SchemaSignals`). | **Research Harness Only** *(not wired into `agent.py`)* |
| **Multi-Test Detector** | [pipelineguardian/tools/multitest_detector.py](pipelineguardian/tools/multitest_detector.py) | `repeated_test_evaluation`: flags test-half variables of `train_test_split` passed to `.score`/`.predict`/`.evaluate` by `> 1` distinct model variables. *(Docstring cites a `has_cv_selection` guard that is not implemented in code.)* | **Research Harness Only** *(not wired into `agent.py`)* |
| **Context Builder** | [pipelineguardian/tools/context_builder.py](pipelineguardian/tools/context_builder.py) | Local AST walk (enforced import ban from rule detectors via `tests/test_context_builder_no_rule_import.py`) extracting **facts only** (`split_call_lines`, `fit_transform_call_sites`, schema signals) into `NotebookContext`. Never passes rule conclusions or AST warnings. | **Research Harness Only** |
| **LLM-Only & LLM-Context Auditors** | [llm_only_auditor.py](pipelineguardian/tools/llm_only_auditor.py), [llm_context_auditor.py](pipelineguardian/tools/llm_context_auditor.py) | Zero-shot raw-source auditor (`llm_only`) and structured-context auditor (`llm_context`). | **Research Harness Only** |
| **Hybrid Router** | [pipelineguardian/tools/hybrid_router.py](pipelineguardian/tools/hybrid_router.py) | Trusts `PREPROCESSING` & `REPRODUCIBILITY` rules; keeps `OVERLAP` & `MULTI_TEST` rules **and unconditionally** escalates to `llm_context_auditor(categories_only=[OVERLAP, MULTI_TEST])`; gates `VALIDATION_STRATEGY` on `SchemaSignals`. | **Research Harness Only** *(has `categories_only` filter bug, §6)* |
| **Condition Dispatcher** | [pipelineguardian/conditions.py](pipelineguardian/conditions.py) | `run_audit(source_path, condition, ...)` for `rule_only`, `llm_only`, `llm_with_context`, and `hybrid`. | **Research Harness Only** |
| **Learned Preprocessing Detectors** | [eval/learned_detector/](eval/learned_detector/README.md) | Experimental RF, Logistic Regression, and Plain-PyTorch GIN classifiers trained on synthetic preprocessing mutations (`v1`/`v2` on `main`; `v3` unmerged on branch `exp/learned-detector`). | **Exploratory Only — NOT in Production or Main 4-Arch Study** |

---

## 3. Experimental Methodology (Phase 10 & Dedicated Benchmarks)

### 3.1 Yang et al. (2022) Corpus & Curation Flow
- **Raw Corpus:** 100 Python/Jupyter notebooks (`eval/yang_corpus/ground_truth/ground-truth.csv`; labels for `pre`, `overlap`, `multi`; `model` is an applicability flag with 65 `Y*` and 35 `N*` rows, never scored). Raw `.ipynb` files live in `eval/yang_corpus/notebooks/` (gitignored externally).
- **Ground-Truth Binarization:** `binarize(v) = v.strip().upper().startswith("Y")` (`eval/phase10_benchmark_runner.py`, `eval/yang_eval.py`). Both `"N*"` and the **34 blank entries** in `pre`/`overlap`/`multi` map to `False`.
- **Pre-Benchmark Exclusions (14 notebooks):** 13 AST syntax errors + 1 raw oversized file (`GitHub-data/notebooks/2021-09-02/nb_1449.py`, 51,329 chars > `CHAR_LIMIT_PROXY = 28,000`), leaving **86 eligible notebooks** (`eval/phase9_manifest.json`).
- **Non-Destructive Repair:** `2021-09-09/nb_334.ipynb` had malformed upstream JSON (`NotJSONError`); the original file is preserved untouched and `resolve_notebook_path()` routes it to [eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb](eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb).

### 3.2 Execution Protocol, Rate Limits & Notebooks vs. Run Records
- **Configuration:** `qwen/qwen3.8-27b` via Groq (`temperature = 0`, `max_tokens = 1500`, `prompt_version = "v1"`, `context_schema_version = "v1"`, `PACING_DELAY_SEC = 25`).
- **Scope (`df = None`):** Yang notebooks have no attached CSV datasets, so `schema_inspector`, `overlap_detector` Check B, and `validation_strategy_reviewer` did not execute in Phase 10.
- **Provider Rate Limits (NOT Context Window):**
  - Preflight cap `GROQ_ON_DEMAND_ITPM_LIMIT = 7,000` input tokens/min (estimated via `len(prompt) / 3.0`, plus explicit override for `nb_3449.py`) deferred **66** runs.
  - Runtime Groq HTTP 429 **Output Tokens Per Minute (`OTPM`) Limit `1,000`** deferred **57** runs.
  - **Note:** Actual prompt/completion token counts were **not logged** in `eval/phase10_llm_call_log.jsonl`.
- **Run-Record vs. Notebook Accounting (`eval/phase10_checkpoint.json`):**

| Architecture | Planned Runs | Run Success | Run Deferred (Preflight 7k ITPM / 429 OTPM) | Run Failed | Scored Notebooks (All Runs OK) | Excluded Notebooks |
|---|---:|---:|---|---:|---:|---:|
| `rule_only` | 86 ($1$/nb) | 86 | 0 (0 / 0) | 0 | 86 | 0 |
| `llm_only` | 258 ($3$/nb) | 216 | 42 (21 / 21) | 0 | 65 | 21 |
| `llm_with_context` | 258 ($3$/nb) | 207 | 51 (24 / 27) | 0 | 63 | 23 |
| `hybrid` | 258 ($3$/nb) | 228 | 30 (21 / 9) | 0 | 74 | 12 |
| **Total** | **860** | **737** | **123** (66 / 57) | **0** | *Common: **62*** | *Union: **24*** |

- **Call Log Reconciliation (`eval/phase10_llm_call_log.jsonl`):** 792 lines = 774 unique LLM run keys (matching the 774 LLM checkpoint keys 1:1) + 18 historical retry entries (`651` `success`, `123` `deferred_oversized`, `18` `failed` retries).
- **Common Population Rule ($N = 62$):** Head-to-head comparisons use the exact 62 notebooks where all 4 architectures achieved `1/1` (`rule_only`) or `3/3` (`llm_*`) `success`, aggregated via majority vote (`votes.count(True) > 1`). Zero-denominator precision/recall/F1 is `0.0`, and $\text{Macro-}F_1 = \frac{1}{3}(F_{1,\text{pre}} + F_{1,\text{overlap}} + F_{1,\text{multi}})$.

---

## 4. Verified Results

### 4.1 Yang Common-Population Results ($N = 62$, Authoritative: [eval/phase10_common_evaluation.json](eval/phase10_common_evaluation.json))
*Ground-truth positives in $N=62$:* `pre` = **16** (46 neg), `overlap` = **4** (58 neg), `multi` = **17** (45 neg).

| Architecture | Macro-$F_1$ | `pre` $F_1$ (P / R) [TP/FP/FN/TN] | `overlap` $F_1$ (P / R) [TP/FP/FN/TN] | `multi` $F_1$ (P / R) [TP/FP/FN/TN] |
|---|---:|---|---|---|
| **`rule_only`** | **0.3757** | 0.6923 (0.9000 / 0.5625) [9/1/7/45] | 0.0000 (0.0000 / 0.0000) [0/4/4/54] | 0.4348 (0.8333 / 0.2941) [5/1/12/44] |
| **`llm_only`** | **0.4411** | 0.7111 (0.5517 / 1.0000) [16/13/0/33] | 0.0000 (0.0000 / 0.0000) [0/6/4/52] | 0.6122 (0.4688 / 0.8824) [15/17/2/28] |
| **`llm_with_context`** | **0.4944** | **0.7442** (0.5926 / 1.0000) [16/11/0/35] | 0.0000 (0.0000 / 0.0000) [0/4/4/54] | **0.7391** (0.5862 / 1.0000) [17/12/0/33] |
| **`hybrid`** | **0.4174** | 0.5000 (0.3333 / 1.0000) [16/32/0/14] | **0.1000** (0.0625 / 0.2500) [1/15/3/43] | 0.6522 (0.5172 / 0.8824) [15/14/2/31] |

### 4.2 Unconstrained Per-Architecture Populations ([eval/phase10_full_benchmark_results.json](eval/phase10_full_benchmark_results.json))
*Descriptive only—do not compare across differing $N$ due to length-biased rate-limit deferrals:*
- `rule_only` ($N=86$): **Macro-$F_1 = 0.4080** (`pre` 0.6250, `overlap` 0.1667, `multi` 0.4324)
- `llm_only` ($N=65$): **Macro-$F_1 = 0.4548** (`pre` 0.7347, `overlap` 0.0000, `multi` 0.6296)
- `llm_with_context` ($N=63$): **Macro-$F_1 = 0.4982** (`pre` 0.7556, `overlap` 0.0000, `multi` 0.7391)
- `hybrid` ($N=74$): **Macro-$F_1 = 0.4283** (`pre` 0.5000, `overlap` 0.0952, `multi` 0.6897)

*(Obsolete `eval/yang_results_llm_only.json` from Sep 14, `Macro-F1 = 0.0513`, was caused by `yang_eval.py` silently treating crashed/rate-limited LLM calls as `False` and is superseded by Phase 10.)*

### 4.3 Dedicated Sub-Benchmarks & Exploratory Learned Detector

| Benchmark | Artifact | Scope / $N$ | Verified Result | Key Caveat |
|---|---|---|---|---|
| **Synthetic Deterministic Fixtures** | [eval/eval.py](eval/eval.py), [eval/results.md](eval/results.md) | 40 `.py` files | P=1.0, R=1.0, F1=1.0 (`TP=21, FP=0, FN=0`) | Controlled fixtures only; fixture 39 (`39_multitest_clean_validation_test.py`) expects `repeated_test_evaluation` despite being a train/val/test split. |
| **Curated Reproducibility** | [eval/reproducibility_benchmark_results.json](eval/reproducibility_benchmark_results.json) | 20 cases (23 obs) | `1.0000` F1 with inline pip check; `0.9333` F1 (`TP=7, FN=1`) with `reproducibility_checker.py` alone | `reproducibility_checker.py` does not inspect inline `# !pip install` commands (`rep_16`). |
| **Curated Validation Strategy** | [eval/validation_benchmark/results_latest.json](eval/validation_benchmark/results_latest.json) | 11 cases | **90.91%** (`10/11`: TP=3, FP=1, FN=0, TN=7) | `val_04_timestamp_irrelevant_metadata` is FP (`qwen/qwen3.8-27b`, 2026-10-18); `val_11` abstained by gate; `prompt_hash` unknown. |
| **Real-World Reproducibility & Kappa** | [eval/real_world_reproducibility/agreement_results.json](eval/real_world_reproducibility/agreement_results.json) | **0 notebooks** | **NOT RUN** | Corpus uncollected (`notebooks: {}`); `annotator2_labels.json` absent; Cohen's kappa NOT computed. |
| **Learned Detector (`main` v1/v2)** | [eval/learned_detector/results/yang_scored_evaluation_v2.json](eval/learned_detector/results/yang_scored_evaluation_v2.json) | 57 Yang notebooks (`pre` only) | RF F1 = **0.0000** (TP=0, FN=18, TN=39) | Collapsed due to TF-IDF shortcuts (`tfidf_leakage` 0/57 in Yang); GIN (`0.8505` synthetic F1) never evaluated on Yang. |
| **Learned Detector (`exp/learned-detector` v3, unmerged)** | Branch `exp/learned-detector` (`5c3f54a`) | 57 Yang notebooks (`pre` only) | RF v3 F1 = **0.5641**, LR v3 F1 = **0.5000** vs. `rule_only` F1 = **0.6667** | Underperforms deterministic rules and regex (`0.5714`) on Yang; retains exploratory research value only. |

---

## 5. Statistical Findings ($N = 62$)

Verified in [eval/statistical_results.json](eval/statistical_results.json) and [eval/phase10_common_evaluation.json](eval/phase10_common_evaluation.json):
1. **Paired Bootstrap $\Delta\text{Macro-}F_1$ ($B = 5{,}000$):**
   - `llm_with_context − llm_only`: **$\Delta = +0.0533$**, 95% CI **$[+0.0125, +0.1027]$**, $p = 0.0218$ *(significant at $\alpha = 0.05$)*.
   - All other 5 pairs span zero (`llm_with_context − rule_only`: $+0.1187$ $[-0.0043, +0.2523]$, $p = 0.0722$; `llm_with_context − hybrid`: $+0.0770$ $[-0.0135, +0.1541]$, $p = 0.0726$).
2. **Paired McNemar Exact Binomial Tests (15 planned / 18 total):**
   - **Surviving Holm-Bonferroni ($\alpha = 0.05$):** `rule_only` vs. `hybrid` on `pre` ($p_{\text{raw}}=0.0001$, $p_{\text{Holm,15}}=0.0016$); `llm_with_context` vs. `hybrid` on `pre` ($p_{\text{raw}} < 0.0001$, $p_{\text{Holm,15}}=0.0000$); `llm_only` vs. `hybrid` on `pre` ($p_{\text{raw}} < 0.0001$, $p_{\text{Holm,18}}=0.0001$) — all driven by `hybrid`'s 32 `pre` FPs.
   - **Surviving BH-FDR only:** `rule_only` vs. `hybrid` and `llm_with_context` vs. `hybrid` on `overlap` ($p_{\text{raw}}=0.0063$, $p_{\text{BH,15}}=0.0238$).
   - **Raw significance only (NOT surviving Holm or BH):** `llm_only` vs. `llm_with_context` on `multi` ($n_{01}=8, n_{10}=1$, $\chi^2_{\text{cc}}=4.0000$, $p_{\text{raw}}=0.0391$, $p_{\text{Holm,15}}=0.4297$, $p_{\text{BH,15}}=0.1172$).

---

## 6. Hybrid Preprocessing False-Positive Analysis (Proven vs. Suspected)

On $N = 62$, `hybrid` produced **32 `pre` FPs** (Precision `0.3333`) vs. **1** in `rule_only` and **11** in `llm_with_context`.
- **Causally Proven from Frozen Code & Checkpoint:**
  1. `hybrid_router.run_hybrid()` retains 100% of `leakage_detector` positives (`10/10` on `pre`) and **unconditionally** invokes `llm_context_auditor.run(pset, context, llm=llm, categories_only=[Category.OVERLAP, Category.MULTI_TEST])` on every notebook.
  2. In Phase 10 (`df = None`), no other tool in `run_hybrid()` can emit `Category.PREPROCESSING`. Yet `hybrid` emitted `pre = True` on **48/62** notebooks (unanimous `3/3` votes on all 48), adding **31 FPs** and **7 TPs** on top of `rule_only`.
  3. Inspection of `llm_context_auditor.py` and `hybrid_router.py` proves two defects: (a) neither `llm_context_auditor.run()` nor `hybrid_router.run_hybrid()` filters `result.findings` to `categories_only`, and (b) `llm_context_auditor._build_prompt()` still passes `fit_transform_call_sites` in `_build_context_block()` and still asks in its footer for `category (one of preprocessing / overlap / multi_test / reproducibility)` under `LLMFinding.category: Category`.
- **Code-Level Suspected Mechanism (Unproven Behaviourally):**
  - Omitting `1. Preprocessing leakage` from `_build_category_list([OVERLAP, MULTI_TEST])` while leaving `"preprocessing"` in the footer/schema and `fit_transform_call_sites` in the context block likely caused `qwen/qwen3.8-27b` to lose the strict definition boundary and over-emit `preprocessing` even on 15 negative notebooks where both `llm_only` and `llm_with_context` predicted `pre = False`. Because raw `LLMFinding` text was not saved in `phase10_checkpoint.json` and frozen runs cannot be re-executed, the internal model reasoning remains a suspected mechanism rather than causally proven.

---

## 7. Limitations, Unresolved Issues & Pending QA

1. **Unlogged API Token Telemetry:** `eval/phase10_llm_call_log.jsonl` does not record actual Groq prompt or completion token counts; token-cost comparisons cannot be claimed.
2. **Non-Random Length Exclusion ($86 \to 62$):** Results apply to notebooks within Groq's `7,000 ITPM` / `1,000 OTPM` limits; `24` longer notebooks (`27.9%`) were deferred.
3. **Experiment Freeze Incomplete:** [eval/experiment_config.yaml](eval/experiment_config.yaml) remains **`UNFROZEN`** (`git_commit_at_freeze: "TBD"`) because `eval/real_world_reproducibility/` has **0 notebooks** and **no Cohen's kappa** (`NOT RUN`).
4. **Dependency QA (`requirements.txt`):** `scipy` (hard-imported by `eval/run_statistical_evaluation.py` and `tests/test_statistics_reproducibility.py`) and `httpx` (required by FastAPI `TestClient` in `tests/test_api.py`) are missing from [requirements.txt](requirements.txt). Running `pytest tests/` in the current `venv` fails collection on `tests/test_statistics_reproducibility.py` unless `scipy` is installed (`260 passed` when ignoring that test file).
5. **Pending Frontend & API QA (Teammate 4 Scope):**
   - [api.py](pipelineguardian/api.py) does not catch `NotJSONError`, `UnicodeDecodeError`, `SyntaxError`, missing `filename`, or Groq API runtime failures (returning HTTP 500 instead of 400/422/502).
   - [frontend/index.html](frontend/index.html) has a missing `.badge.confidence` style on its preview card, does not render `issue.category` or `issue.source`, does not HTML-escape `tools_run`/`tools_skipped`, and its `"Group split issue"` example button clears the CSV input (`12_group_leak_random_split.py` yields 0 issues without a CSV).
6. **Historical Phase 10 Report Discrepancies:** Original `eval/phase10_*.md` files retain pre-audit discrepancies (e.g., 11 non-existent IDs in `phase10_common_evaluation_report.md` §5, swapped counts in `phase10_validation_report.md` §4.1, wrong model/ceiling/hybrid explanation in `phase10_paper_integration.md`, wrong Table 5 in `phase10_publication_tables.md`). Use the reconciled versions in [audit/corrected/](audit/corrected/) and [audit/PHASE10_SOURCE_OF_TRUTH.md](audit/PHASE10_SOURCE_OF_TRUTH.md) for IEEE paper drafting.

---

## 8. Future Work

- Add `scipy` and `httpx` to `requirements.txt`, harden `api.py` error handling, and fix `frontend/index.html` example/badge/escaping issues.
- Decide whether `overlap_detector` and `multitest_detector` should remain research-only or be integrated into `agent.py` (with the `has_cv_selection` guard implemented cleanly).
- Fix `categories_only` filtering and prompt construction in `llm_context_auditor.py` / `hybrid_router.py` for any future v2 benchmark (without altering frozen Phase 10 artifacts).
- Collect and blind dual-annotate 40–60 public notebooks in `eval/real_world_reproducibility/` to compute genuine Cohen's kappa and close `experiment_config.yaml`.
- Explore runtime dataset profiling for `overlap` detection and higher-tier context/chunking for notebooks exceeding 7,000 ITPM.
