# PipelineGuardian

> **Audit Reconciliation Notice:** Proposed corrected `README.md` for synced `main` (`d150607`). Fixes unclosed code fences, updates synthetic fixture count (`40`) and `TP=21`, updates Stack model to `qwen/qwen3.8-27b`, separates production CLI/API scope (`agent.py`) from the 4-architecture research harness (`conditions.py`) and isolated `eval/learned_detector/`, and adds Phase 10 summary + CLI exit code `2`.

Most ML bugs aren't syntax errors. They're things like fitting a scaler before a train-test split, using dataset-wide fillna statistics, missing random seeds, or mismatched train/test split strategies.

PipelineGuardian is an ML experimentation auditor for `.ipynb` notebooks and `.py` scripts combining deterministic static analysis (`ast` + regex), pandas schema inspection, and conditional LLM reasoning (`qwen/qwen3.8-27b` via Groq and LangChain).

---

## Production App vs. Research Harness

PipelineGuardian shares core detectors across two distinct entrypoints:

1. **Production CLI / FastAPI / Web UI (`pipelineguardian/agent.py`):**
   - `leakage_detector` (deterministic AST preprocessing & target-in-features checks)
   - `reproducibility_checker` (deterministic seeds & `random_state`; `requirements.txt` check runs when `--project-dir` is passed in CLI, not in API uploads)
   - `schema_inspector` (deterministic pandas signals when a CSV is supplied)
   - `validation_strategy_reviewer` (conditional LLM review invoked **only** when `schema_inspector` finds timestamp, group, or class-imbalance signals)
2. **Four-Architecture Research Harness (`pipelineguardian/conditions.py`):**
   - Evaluates `rule_only`, `llm_only`, `llm_with_context`, and `hybrid` (`hybrid_router.py`), and adds deterministic `overlap_detector` and `multitest_detector`.
   - `eval/learned_detector/` is an **isolated experimental research module** and is **not** integrated into the production CLI, API, or four-architecture evaluation.

### Research Scope Diagram

```text
                    Notebook / Script
                           │
                      AST / Parser
                           │
             ┌─────────────┴─────────────┐
             │                           │
      Deterministic Rules          Structured Context
             │                           │
             └─────────────┬─────────────┘
                           │
          ┌────────────────┼────────────────┐
          │                │                │
      rule_only        llm_only      llm_with_context
          │                │                │
          └────────────────┴────────────────┘
                           │
                         hybrid
```

The model currently used for LLM conditions is `qwen/qwen3.8-27b` through Groq and LangChain (see `pipelineguardian/llm_config.py` for `MODEL_CHANGE_LOG`).

---

## Output Schema

Every finding is returned as a typed `Issue` (`check_name`, `category`, `source`, `severity`, `confidence` [`deterministic` | `inferred`], `message`, `evidence`, `line`, `cell`, `suggested_fix`) without an artificial composite quality score.

---

## Evaluation

### Synthetic Deterministic Corpus (`eval/eval.py`)

40 controlled `.py` fixtures (`eval/synthetic_notebooks/`, `eval/expected.json`) verifying `leakage_detector`, `reproducibility_checker`, `overlap_detector` (Check A), and `multitest_detector`:

```bash
python -m eval.eval
```

Current recorded result (`eval/results.md`):

```text
Precision: 1.0
Recall:    1.0
F1:        1.0
TP=21 FP=0 FN=0
```

*(Controlled fixtures only — not evidence of real-world generalization; note fixture `39_multitest_clean_validation_test.py` reflects a known `multitest_detector.py` limitation.)*

### Yang et al. (2022) Corpus — Phase 10 Common-Population Evaluation

- **Eligible Manifest:** 86 of 100 notebooks (`eval/phase9_manifest.json`; 13 AST syntax errors + 1 >28k-char file excluded). Raw notebooks in `eval/yang_corpus/notebooks/` are gitignored externally.
- **Common Scored Set ($N = 62$, $K = 3$ majority vote):** 24 notebooks deferred under Groq `7,000 ITPM` / `1,000 OTPM` rate limits. On $N = 62$ (`eval/phase10_common_evaluation.json`):
  - `llm_with_context`: **Macro-F1 = 0.4944**
  - `llm_only`: **Macro-F1 = 0.4411**
  - `hybrid`: **Macro-F1 = 0.4174** *(affected by missing `categories_only` output filtering in `hybrid_router.py`/`llm_context_auditor.py`)*
  - `rule_only`: **Macro-F1 = 0.3757** (`0.9000` preprocessing precision)

### Dedicated Sub-Benchmarks

- **Reproducibility (`eval/reproducibility_benchmark_results.json`, $N=20$):** `1.0000` F1 with benchmark inline-pip check; `0.9333` F1 (`reproducibility_checker.py` alone).
- **Validation Strategy (`eval/validation_benchmark/results_latest.json`, $N=11$):** `10/11` (`90.91%`).
- **Real-World Reproducibility (`eval/real_world_reproducibility/`):** Framework initialized; **0 notebooks collected**, agreement **NOT RUN** (`eval/experiment_config.yaml` remains `UNFROZEN`).

---

## Usage

### CLI

```bash
python -m pipelineguardian.cli audit notebook.ipynb

python -m pipelineguardian.cli audit script.py \
    --data data.csv \
    --target churn \
    --project-dir . \
    --json
```

CLI exit codes:
- `0` → no high-severity findings
- `1` → one or more high-severity findings
- `2` → audit execution error

### API

```bash
uvicorn pipelineguardian.api:app --reload
```

### Tests

```bash
pytest tests/ -v
```

Test suite on `origin/main` (`docs/submission/test_run_output.txt`): `237 passed`.

---

## Stack

- Python, Python AST
- FastAPI, Uvicorn, Pydantic
- Pandas, nbformat
- Pytest
- LangChain, Groq (`qwen/qwen3.8-27b`)

*(Note: `eval/run_statistical_evaluation.py` additionally requires `scipy`, and FastAPI `TestClient` in `tests/test_api.py` requires `httpx`.)*

---

## Setup

```bash
python -m venv venv
# macOS/Linux: source venv/bin/activate
# Windows:     venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env   # set GROQ_API_KEY
pytest tests/ -v
```

---

## Live Demo & Examples

- **Frontend:** https://pipelineguardian-eight.vercel.app/
- **Backend:** https://pipelineguardian-api.onrender.com/ *(Render free tier; cold start ~30–50s)*

Deterministic examples in `eval/synthetic_notebooks/` usable directly via CLI/API/Web UI:
- `01_scaler_leak.py` (preprocessing leakage)
- `07_missing_random_state.py` (reproducibility)
- `12_group_leak_random_split.py` (**requires `--data` / CSV upload with a group column** to trigger `schema_inspector` + `validation_strategy_reviewer`)

Research-harness-only examples (`python -m eval.yang_eval` / `conditions.run_audit`):
- `19_multitest_repeated_peek.py`
- `20_multitest_cv_then_final_eval.py`
