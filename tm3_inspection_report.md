# Teammate 3 Inspection Report: Validation Strategy + Ground Truth / Agreement

> **Branch**: `eval/validation-ground-truth`  
> **Inspection date**: 2026-10-10  
> **Status**: Read-only — no files modified.

---

## 1. All 11 Validation-Strategy Benchmark Cases

**File**: [`eval/validation_benchmark/ground_truth.json`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/validation_benchmark/ground_truth.json)

| ID | Signal Type | Expected `is_appropriate` | Notes |
|----|------------|--------------------------|-------|
| `val_01_time_series_random_split` | timestamp | **false** | Random `train_test_split` on `date` column → lookahead leakage |
| `val_02_time_series_temporal_split` | timestamp | true | Chronological cutoff slice |
| `val_03_time_series_split_class` | timestamp | true | `TimeSeriesSplit` |
| `val_04_timestamp_irrelevant_metadata` | timestamp | true | `created_at` dropped before feature matrix; random split acceptable |
| `val_05_grouped_random_split` | group | **false** | `patient_id` split row-wise, leaking entity identity |
| `val_06_grouped_groupkfold_split` | group | true | `GroupKFold` on `patient_id` |
| `val_07_grouped_groupshufflesplit` | group | true | `GroupShuffleSplit` on `user_id` |
| `val_08_imbalanced_unstratified_split` | imbalance | **false** | 1% fraud target, no `stratify=` |
| `val_09_imbalanced_stratified_split` | imbalance | true | `train_test_split(..., stratify=y)` |
| `val_10_imbalanced_stratifiedkfold` | imbalance | true | `StratifiedKFold` |
| `val_11_no_signals_standard_split` | none | true | No timestamp/group/imbalance; standard split fine |

> **Verified**: 3 are negative (inappropriate), 8 are positive (appropriate). Cases 1, 5, and 8 are the "catch" cases.

---

## 2. LLM Reviewer: Entry Point and Execution

### Module
[`pipelineguardian/tools/validation_strategy_reviewer.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/pipelineguardian/tools/validation_strategy_reviewer.py)

### Key functions
| Function | Lines | Role |
|----------|-------|------|
| `review(pset, signals, llm=None)` | L101–123 | **Public entry point**. Builds the prompt, calls LLM, converts `ValidationJudgment` → `list[Issue]`. Returns `[]` if appropriate. |
| `build_default_llm()` | L77–98 | Lazily imports `ChatGroq`, reads `GROQ_API_KEY` from `.env`, wraps with `.with_structured_output(ValidationJudgment)`. |
| `_build_prompt(pset, signals)` | L35–74 | Constructs the few-shot-style rubric prompt. Scoped to split strategy only — explicitly tells LLM to ignore seeds, random_state, etc. |
| `ValidationJudgment` (Pydantic) | L18–27 | Structured output: `is_appropriate: bool`, `reasoning: str`, `suggested_fix: str`. |

### How the reviewer is invoked (in production)
Via [`pipelineguardian/agent.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/pipelineguardian/agent.py) [`audit()`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/pipelineguardian/agent.py#L26-L69):
1. `schema_inspector.inspect(df, target_col)` returns `SchemaSignals`.
2. If `signals.has_trigger` → call `validation_strategy_reviewer.review(pset, signals)`.
3. Otherwise → skip (logged in `tools_skipped`).

> **Gate**: the LLM is **never called** when `has_trigger` is False (case `val_11`). This is a plain Python `if`-statement, not an LLM routing decision.

### How to run it directly against the benchmark
```powershell
# From the repo root (GROQ_API_KEY must be set in .env):
python -m eval.run_validation_benchmark
```
This script ([`eval/run_validation_benchmark.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/run_validation_benchmark.py)):
- Loads all 11 cases from `validation_benchmark/ground_truth.json`.
- For `val_11` (no signals): **skips the LLM** via the `sig.has_trigger` gate; predicts `appropriate=True` deterministically.
- For cases 1–10 (signals present): calls `review()` which calls the real Groq API.
- Prints per-case PASS/FAIL + confusion matrix summary.

---

## 3. Benchmark Runners, Evaluation Scripts, and Tests

### Benchmark runners
| Script | Command | Scope |
|--------|---------|-------|
| [`eval/run_validation_benchmark.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/run_validation_benchmark.py) | `python -m eval.run_validation_benchmark` | **Validation-strategy LLM reviewer** — 11 curated cases, real API calls |
| [`eval/eval.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/eval.py) | `python -m eval.eval` | Deterministic detectors (leakage, reproducibility, overlap, multitest) on 40 synthetic fixtures; **LLM reviewer intentionally excluded** |
| [`eval/yang_eval.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/yang_eval.py) | `python -m eval.yang_eval --condition rule_only` | Yang corpus (100 notebooks, PREPROCESSING/OVERLAP/MULTI_TEST); 4 architectures; McNemar tests |

### Evaluation support scripts
| Script | Purpose |
|--------|---------|
| [`eval/compute_agreement.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/compute_agreement.py) | Cohen's Kappa + % agreement between two annotator JSON files |
| [`eval/ingest_real_world.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/ingest_real_world.py) | Ingests `.ipynb`/`.py` files into `real_world_reproducibility/` framework |
| [`eval/validation_strategy_demo.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/validation_strategy_demo.py) | Demo script |
| [`eval/demo_before_after.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/demo_before_after.py) | Before/after demo pair |

### Relevant test files
| Test file | What it covers |
|-----------|---------------|
| [`tests/test_yang_eval.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tests/test_yang_eval.py) | `load_ground_truth()` binarization, `mcnemar_test()`, `compare_architectures()` |
| [`tests/test_hybrid_router.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tests/test_hybrid_router.py) | Hybrid routing logic |
| [`tests/test_llm_context_auditor.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tests/test_llm_context_auditor.py) | LLM-with-context auditor |
| [`tests/test_llm_only_auditor.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tests/test_llm_only_auditor.py) | LLM-only auditor |
| [`tests/test_schema_inspector.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tests/test_schema_inspector.py) | `schema_inspector.inspect()` signal extraction |
| [`tests/test_reproducibility_checker.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tests/test_reproducibility_checker.py) | Reproducibility checker |
| [`tests/test_detectors_against_fixtures.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tests/test_detectors_against_fixtures.py) | Detectors vs synthetic fixtures |

> **Note**: There is no `test_validation_strategy_reviewer.py` or `test_run_validation_benchmark.py` in `tests/`. The reviewer is currently tested only via the benchmark runner itself and indirect agent tests.

---

## 4. Rubric Files

All three are in [`eval/rubrics/`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/rubrics/):

| File | Purpose |
|------|---------|
| [`validation_strategy_rubric.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/rubrics/validation_strategy_rubric.md) | Defines INCORRECT/ACCEPTABLE labels for temporal, grouped-entity, and imbalanced splits (3 scenarios each) |
| [`reproducibility_rubric.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/rubrics/reproducibility_rubric.md) | Defines issue/no-issue labels for 5 sub-checks: Python seed, NumPy seed, PyTorch seed, `random_state`, unpinned deps |
| [`agreement_protocol.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/rubrics/agreement_protocol.md) | Primary: independent dual-annotation (Cohen's κ + % agreement on random 20%); Secondary: blind self-relabeling after ≥48h. **Explicitly prohibits fabricating agreement numbers.** |

---

## 5. Ground-Truth Labels: Sources and Independence

### Curated synthetic benchmark (11 validation + 20 reproducibility cases)
| File | Cases | Source | Independent of detector predictions? |
|------|-------|--------|--------------------------------------|
| [`eval/validation_benchmark/ground_truth.json`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/validation_benchmark/ground_truth.json) | 11 | Hand-authored against `validation_strategy_rubric.md` | **YES** — each case is a self-contained code snippet with pre-assigned label derived from the rubric rules |
| [`eval/reproducibility_benchmark/ground_truth.json`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/reproducibility_benchmark/ground_truth.json) | 20 | Hand-authored against `reproducibility_rubric.md` | **YES** — same pattern; labels are determined by objective criteria (seed present/absent), not by running detectors |

### Yang corpus ground truth
| File | Format | Source | Independence |
|------|--------|--------|--------------|
| [`eval/yang_corpus/ground_truth/ground-truth.csv`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/yang_corpus/ground_truth/ground-truth.csv) | CSV, 100 rows | **External**: the Yang et al. academic study (GitHub-data notebooks, labeled for PREPROCESSING/OVERLAP/MULTI_TEST) | **YES** — external human-labeled corpus predating PipelineGuardian entirely |
| `eval/yang_corpus/ground_truth/manual-labels.csv` | CSV | Appears to be a supplementary manual annotation | **ASSUMPTION**: likely from the same Yang study; not verified |
| `eval/yang_corpus/ground_truth/analysis-result.csv` | CSV | Appears to be a prior analysis result | **ASSUMPTION**: could be Yang study's own detector output |

> **Yang binarization rule (LOCKED at §6.2 in yang_eval.py)**: A cell is positive if it starts with `'Y'`. Qualitative suffixes like `'Y (mean)'`, `'Y (MinMaxScaler)'` are still positive. `'N'` and blank are negative. The `'model'` column is **never read as a label**.

### Real-world reproducibility corpus
| Location | Status |
|----------|--------|
| [`eval/real_world_reproducibility/ground_truth.json`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/real_world_reproducibility/ground_truth.json) | **UNFROZEN — `notebooks: {}`** — no notebooks ingested yet |

> **VERIFIED**: The real-world corpus has zero actual notebook entries. The `notebooks/` subdirectory does not exist. Labels are entirely `null`. **No ground truth exists here yet.**

---

## 6. Notebook Ingestion Pipeline and Public-Notebook Datasets

### Ingestion script
[`eval/ingest_real_world.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/ingest_real_world.py) — `ingest(input_dir)`:
1. Globs `.ipynb` / `.py` files from `input_dir`.
2. Copies each to `eval/real_world_reproducibility/notebooks/` with ID prefix (`rw_nb_001_`, etc.).
3. Calls `load_source()` (notebook parser) to verify loadability.
4. Populates `ground_truth.json` with empty label template (`missing_python_seed: null`, etc.).

```powershell
# Usage:
python -m eval.ingest_real_world --input_dir path/to/raw_notebooks
```

### Yang corpus notebooks
- **Location**: `eval/yang_corpus/notebooks/` — **not present in the working tree** (no such subdirectory exists; only `ground_truth/` sub-dir is present).
- The `yang_eval.py` references `NOTEBOOKS_DIR = eval/yang_corpus/notebooks/` but the notebooks themselves are not committed. They are part of the external Yang et al. dataset.
- **`llm_call_log.jsonl`** shows 9 actual LLM calls were made on `2026-09-14` (e.g. `2021-09-05-nb_1244.ipynb`, `2021-09-07-nb_949.ipynb`) — **confirming the Yang corpus notebooks were available at that time** but are not currently in the repo.

### Synthetic notebooks dataset
- [`eval/synthetic_notebooks/`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/synthetic_notebooks/) — **40 hand-crafted `.py` fixtures** + 2 demo notebooks. These ARE committed and directly usable.

---

## 7. Environment Variables, Dependencies, and Run Commands

### Required environment variable
```
GROQ_API_KEY=<your-groq-api-key>
```
Loaded via `python-dotenv` from [`.env`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/.env) at project root.  
**Status**: `.env` is present and contains a live key.

> [!CAUTION]
> The `.env` file contains a real API key. It is listed in `.gitignore` but should not be committed or shared.

### LLM configuration
[`pipelineguardian/llm_config.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/pipelineguardian/llm_config.py):
```python
LLM_MODEL      = "qwen/qwen3.8-27b"   # Groq-hosted
LLM_PROVIDER   = "groq"
LLM_TEMPERATURE = 0
LLM_MAX_TOKENS  = 1500
LLM_RUNS_PER_NOTEBOOK = 3
```
> Note: `run_manifest.jsonl` shows previous runs used `llama-3.3-70b-versatile`; the current config is `qwen/qwen3.8-27b`. This is a real model change — `PROMPT_VERSION` should be bumped before new Yang corpus runs per `llm_config.py`'s own docstring.

### Dependencies (from `requirements.txt`)
```
pandas==2.3.3
nbformat==5.10.4
pydantic==2.13.4
pytest==8.2.0
langchain-groq==0.1.9
langchain-core==0.2.43
python-dotenv==1.0.1
fastapi==0.111.0
uvicorn==0.29.0
python-multipart==0.0.9
```
All installed successfully (exit code 0 confirmed).

### Key run commands
```powershell
# 1. Run unit tests (no API key needed — LLM import is lazy):
python -m pytest tests/ -q

# 2. Run deterministic-only synthetic fixture eval:
python -m eval.eval

# 3. Run validation-strategy LLM benchmark (API calls, costs tokens):
python -m eval.run_validation_benchmark

# 4. Run Yang corpus — rule_only (no LLM calls):
python -m eval.yang_eval --condition rule_only

# 5. Run Yang corpus — LLM conditions (requires Yang notebooks in eval/yang_corpus/notebooks/):
python -m eval.yang_eval --condition llm_only --runs 3
python -m eval.yang_eval --condition hybrid --runs 3

# 6. Ingest real-world notebooks (populate corpus before annotating):
python -m eval.ingest_real_world --input_dir /path/to/raw_notebooks

# 7. Compute inter-rater agreement:
python -m eval.compute_agreement --ann1 path/ann1.json --ann2 path/ann2.json
```

---

## Summary of Verified vs Assumed Findings

| Finding | Status |
|---------|--------|
| 11 validation benchmark cases in `validation_benchmark/ground_truth.json` | ✅ Verified |
| LLM entry point: `validation_strategy_reviewer.review()` | ✅ Verified |
| Run command: `python -m eval.run_validation_benchmark` | ✅ Verified |
| `eval.py` explicitly excludes LLM reviewer from scoring | ✅ Verified |
| `val_11` (no signals) bypasses LLM via `has_trigger` gate | ✅ Verified |
| All 3 rubric files present in `eval/rubrics/` | ✅ Verified |
| Curated labels are independent of detector predictions | ✅ Verified (hand-authored against rubric) |
| Yang ground truth is external (predates PipelineGuardian) | ✅ Verified (CSV structure, `yang_eval.py` docstring) |
| Real-world corpus is empty (no notebooks ingested) | ✅ Verified (`notebooks: {}`, no `notebooks/` dir) |
| Yang notebooks not currently in repo | ✅ Verified (directory `yang_corpus/notebooks/` absent) |
| `manual-labels.csv` and `analysis-result.csv` are from Yang study | ⚠️ Assumed (not confirmed from documentation) |
| Agreement protocol has NOT been executed yet | ✅ Verified (report §4 explicitly states this) |
| `GROQ_API_KEY` present in `.env` | ✅ Verified |
| Model changed from `llama-3.3-70b-versatile` → `qwen/qwen3.8-27b` without `PROMPT_VERSION` bump | ✅ Verified (run_manifest vs llm_config.py) |
