# PipelineGuardian — Engineering QA & Release Verification Report

**Date:** 2026-12-03  
**Workspace:** `c:\Users\badal\Downloads\pipelineguardian-1`  
**Base Commit:** `0171fdb` (`docs: streamline to README, PROJECT_REVIEW, and audit/ARCHIVE`)  
**Runtime Environment:** Windows (`win32`), Python `3.13.14`, Node.js `v24.13.0`, npm `11.6.2`

---

## A. Executive Summary

- **Overall QA Status:** Conditional Pass — Core product verified after defect fixes; non-product external-corpus and optional-dependency gaps remain documented.
- **Release Recommendation:** **Ready with documented limitations** for production CLI (`pipelineguardian.cli`), FastAPI backend (`pipelineguardian.api`), React web UI (`frontend/`), deterministic AST/pandas checks, and structured error handling.
- **Key Accomplishments During QA:**
  - Executed the automated `tests/` suite (**266** initial tests -> **270** after adding 4 regression tests; **269 passed**, **1 failed**).
  - Verified CLI, FastAPI endpoints (`/health`, `/capabilities`, `/audit`), JSON output serialization, `.ipynb`/`.py` ingestion, malformed input handling, failure classification, `.gitignore` rules, Git secret history, and live frontend/backend browser integration (`127.0.0.1:3000` <-> `127.0.0.1:8000`).
  - Identified and fixed **5 functional/hygiene defects** (HTTP `422` misclassification on LLM/network/empty-response errors, case-sensitive `.PY`/`.IPYNB` extension handling, `AttributeError` on `.ipynb` cells missing `source`, unguarded `None` LLM responses, and missing source reset / `*.tsbuildinfo` ignore rules).
- **Important Unresolved Issues & Blockers:**
  1. **1 pre-existing failing test** in `tests/test_phase10_runner_safety.py::test_architecture_specificity_and_preflight` because `eval/yang_corpus/notebooks/` is intentionally gitignored and absent in the workspace.
  2. **Live external Groq API execution** during live UI/backend runs returned `Connection error.` (HTTP `503 LLM dependency unavailable: Connection error.`) due to blocked outbound Groq API connectivity in this session; LLM dispatch and structured error paths were verified using mocked `StructuredLLM` and simulated fault injection.
  3. **Dependency inconsistencies**: `requirements.txt` omits `httpx` (needed for FastAPI `TestClient`) and `scipy` (needed for `eval/run_statistical_evaluation.py` and statistical tests), and the isolated exploratory subpackage `eval/learned_detector/tests/` had 8 collection errors because `scikit-learn`/`joblib` from `eval/learned_detector/requirements.txt` are not installed in the active environment.

---

## B. Test Suite Results

### 1. Primary Test Suite (`tests/`)
- **Framework:** `pytest 9.1.1` (configured via `pytest.ini` with `testpaths = tests`)
- **Exact Command:** `python -m pytest -v --durations=10`

| Run | Collected | Passed | Failed | Skipped | Errors | Warnings | Duration |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Initial Baseline** | 266 | 265 | 1 | 0 | 0 | 2 | 32.80s |
| **Final (After QA Fixes)** | 270 | 269 | 1 | 0 | 0 | 3 | 46.00s |

- **Remaining Failure (Both Runs):**
  - `tests/test_phase10_runner_safety.py::test_architecture_specificity_and_preflight` (`AssertionError: assert False` on `runner.check_preflight_request("llm_only", nb_3449_id, nb_3449_path)`).
  - **Root Cause:** `eval/yang_corpus/notebooks/2021-09-27-nb_3449.ipynb` and `2021-09-05-nb_1244.ipynb` are absent because `eval/yang_corpus/notebooks/` is excluded via `.gitignore` (per `eval/yang_corpus/README.md`). In `eval/phase10_benchmark_runner.py`, `get_request_prompt()` raises `FileNotFoundError`, which `check_preflight_request()` catches and converts to `(False, "")`. Kept untouched so test coverage is not falsified.

### 2. Additional Suites & Verification Runs
- **Synthetic Deterministic Benchmark (`python -m eval.eval`):** **PASS** — `Precision: 1.0`, `Recall: 1.0`, `F1: 1.0` (`TP=21, FP=0, FN=0` across 40 fixtures).
- **Targeted Post-Final-Edit Regression (`python -m pytest tests/test_cli.py tests/test_api.py -v`):** **14 passed**, 0 failed, 3 warnings in `14.45s`.
- **Frontend Production Build (`npm.cmd run build` / `tsc -b && vite build` in `frontend/`):** **PASS** — exit `0` in `33.16s` (`dist/assets/AuditPage-BzySadAO.js` built cleanly).
- **Isolated Exploratory Suite (`python -m pytest eval\learned_detector\tests --collect-only -q`):** **9 collected, 8 collection errors** (`20.83s`). Separate module (`eval/learned_detector/requirements.txt`); not part of `pytest.ini` `testpaths`. Collection failed due to missing `joblib` and `sklearn` in the active Python environment (`test_baseline_logreg.py`, `test_baseline_rf.py`, `test_gnn_model.py`, `test_notebook_adapter.py`, `test_synthetic_robustness.py`, `test_yang_contract.py`, `test_yang_evaluation.py`, `test_yang_evaluation_v2.py`).

---

## C. QA Coverage

| Area | What Was Tested | Actual Result | Status | Evidence / Reference |
|---|---|---|---|---|
| **CLI** | `--help`, `audit --help`, invalid command, `.py`/`.ipynb` audits, `--data`, missing CSV, `--project-dir`, `--json`, missing source file, `.txt` input | Exit codes `0` (clean), `1` (high finding), `2` (missing file / bad command / LLM error); warns & continues on missing `--data`. Note: `.txt` with valid Python (`hello`) runs AST instead of rejecting extension. | **PASS** | `tests/test_cli.py` (3 passed), CLI probe (`qa_probe.py`) |
| **FastAPI Endpoints** | `GET /health`, `GET /capabilities`, `POST /audit` across valid `.py`/`.ipynb`, uppercase `.PY`/`.IPYNB`, `.exe`/`.txt`, invalid `condition`, missing file, bad CSV, syntax errors, LLM failures | `/health` -> `200`; `/capabilities` -> `200`; valid/uppercase -> `200`; invalid ext/condition/CSV -> `400`; parse/syntax/missing payload -> `422`; missing key/LLM/network errors -> `503` (after fix). | **PASS** | `tests/test_api.py` (11 passed), uvicorn logs |
| **JSON Output** | `cli --json`, `AuditReport` schema, `issues` fields, `line`/`cell`, `tools_run`/`tools_skipped`, empty `issues: []`, `source_path` masking, JSON error `detail` | All responses valid JSON (`json.loads` clean), no non-serializable objects, tempfile paths never leaked (`source_path == filename`). | **PASS** | `test_cli_json_mode_produces_valid_json`, `tests/test_api.py`, `tests/test_models.py` |
| **Notebook Ingestion** | Multi-cell `.ipynb`, markdown exclusion, `execution_count` ordering, `line_to_cell` mapping, `%matplotlib`/`!pip` single-line magics, empty `.ipynb`, invalid JSON, missing cell `source` | Execution order `[1,2,3]` correctly flags `scaler_fit_before_split` at `line 3, cell 0`; missing `source` now degrades to `""` (`200`). Known limit: multi-line `%%bash` cell magics fail `ast.parse` (`422`). | **PASS** | `pipelineguardian/tools/notebook_parser.py`, `tests/test_api.py`, `qa_probe.py` |
| **Python File Ingestion** | Clean `.py`, buggy `.py` fixtures, empty `0`-byte `.py`, uppercase `.PY`, 5,000-line `.py`, syntax error, non-UTF-8 binary `.py` | Valid/empty/5k-line/uppercase -> `200`; syntax error & binary non-UTF-8 -> `422`. | **PASS** | `eval/synthetic_notebooks/` (40 fixtures via `eval.eval`), `qa_probe.py` |
| **Malformed Inputs** | Empty `.py`, empty `.ipynb`, invalid JSON `.ipynb`, missing cell `source`, binary `.py`, corrupt CSV, `.exe`/`.txt` uploads, invalid `condition` | Zero unhandled 500 tracebacks; HTTP `400`/`422` returned cleanly with descriptive `detail`. | **PASS** | `tests/test_api.py`, `qa_probe.py` |
| **API / LLM Failure Handling** | Missing `GROQ_API_KEY`, `TimeoutError`, `ConnectionError`, malformed model `ValueError`/JSON, `None` model response, HTTP `429`/`413` eval runner safety, secret redaction | Mocked & live-API-connection failures return `503 LLM dependency unavailable`; `None` responses raise `RuntimeError`; deterministic `rule_only` unaffected. Live Groq 200-OK round-trip **blocked** (`Connection error.`). | **PASS** *(mocked/error paths)* / **BLOCKED** *(live Groq API)* | `test_audit_endpoint_llm_failures_return_503`, `test_yang_eval.py`, `test_phase10_runner_safety.py`, live uvicorn 503 log |
| **Frontend / Backend Integration** | Edge CDP E2E on `/audit` (`127.0.0.1:3000` -> `127.0.0.1:8000`): health ping, `.ipynb` upload + cell/line finding, Clear reset, `.py` clean partial audit, `.py`+CSV+target (`rule_only`), `llm_only`/`llm_with_context`/`hybrid` requests + `503` UI banner; `pytest` dispatch tests for all 4 conditions + `production` | UI uploads `.ipynb`/`.py`/`.csv`, highlights exact offending line, shows `Partial audit completed` when checks skip, resets via `Clear`, and displays `DEPENDENCY UNAVAILABLE` on `503`. All 4 condition dispatchers verified in `pytest`; live Groq UI output **blocked** (`Connection error.`). | **PASS** *(deterministic/UI/dispatch)* / **BLOCKED** *(live Groq call)* | `qa_e2e_ui.mjs`, `tests/test_conditions_dispatch.py`, `tests/test_hybrid_router.py`, `npm run build` |
| **Security & Secrets** | Scanned all `git ls-files` and full `git log --all` regex history (`gsk_`, `AIza`, `sk-`, `ghp_`, `AKIA`, `password=`, `secret=`, `api_key=`) | Zero committed credentials in tracked files or Git history; matches only in `.env.example` placeholder and secret-redaction regex/unit tests. Local `.env` present & gitignored. | **PASS** | `git ls-files` scan, `git log --all -G` scan |
| **`.gitignore`** | Audited `.gitignore` vs tracked files & `git status --short` (`frontend/node_modules`, `dist`, `.env`, caches, `tsconfig.tsbuildinfo`, `yang_corpus/notebooks/`) | `.env` untracked; added `*.tsbuildinfo` so `frontend/tsconfig.tsbuildinfo` is ignored. Tracked `eval/*.jsonl` and `phase10_checkpoint.json` are deliberate benchmark logs. | **PASS** | `.gitignore` |
| **Dependency Consistency** | Audited `requirements.txt`, `eval/learned_detector/requirements.txt`, `frontend/package.json`, `package-lock.json`, `pip check` | **Gaps found:** `requirements.txt` omits `httpx` (`test_api.py`) & `scipy` (`test_statistics_reproducibility.py`); active Python `3.13.14` runs newer versions (`pandas 3.0.5` vs `2.3.3`, `langchain-core 1.7.0` vs `0.2.43`); `learned_detector` deps (`sklearn`/`joblib`) missing in active env; `earthaccess` has pre-existing env warnings (`pip check`). Frontend lockfile consistent (`npm ci --offline --dry-run` exit `0`). | **FAIL** | `requirements.txt`, `eval/learned_detector/requirements.txt`, `pip list`, `pip check`, `npm ci --offline --dry-run` |
| **Clean Installation** | Tested `npm.cmd ci --offline --ignore-scripts --dry-run` (frontend) and isolated `python -m venv` + `pip install -r requirements.txt --no-index` (backend) | Frontend lockfile offline dry-run succeeded (`exit 0`). Isolated Python venv created cleanly, but `pip install --no-index` failed (`No matching distribution found for pandas==2.3.3`) because sandbox blocks PyPI network access and lacks an offline wheelhouse. | **PASS** *(frontend dry-run)* / **BLOCKED** *(Python PyPI install)* | `npm ci` (`task-1242`), `venv` install (`task-1241`) |

---

## D. Defects Found and Fixed

### Defect 1: FastAPI Misclassified LLM Timeouts, Network Errors, and Model Output Failures as File Parse Errors (`HTTP 422`)
- **Description:** When `TimeoutError`, `ConnectionError`, malformed JSON/parser `ValueError`, or a `None` response occurred during LLM evaluation, `POST /audit` returned `HTTP 422 ("Could not parse or audit source file: ...")` instead of `HTTP 503 ("LLM dependency unavailable: ...")`, preventing `AuditPage.tsx` from displaying the `DEPENDENCY UNAVAILABLE` state.
- **Root Cause:** `_is_llm_dependency_error()` in `pipelineguardian/api.py` only inspected `groq` module/class names and narrow strings (`api_key`, `tool_use_failed`, `authentication`, `rate_limit`), omitting `TimeoutError`, `ConnectionError`, `httpx`/`httpcore`/`langchain` errors, and non-Groq-prefixed LLM invocation failures; furthermore, source parsing was not isolated prior to LLM execution.
- **Fix Implemented:**
  - Updated `pipelineguardian/api.py` to run `load_source()` and `ast.parse()` upfront (`HTTP 422` strictly for invalid source files/syntax), expanded `_is_llm_dependency_error()` for timeout/connection/http/langchain/rate-limit/empty-response exceptions, and mapped post-parse failures under LLM conditions (`requires_llm`) to `HTTP 503`.
  - Guarded `llm.invoke(prompt) is None` in `pipelineguardian/tools/llm_only_auditor.py`, `pipelineguardian/tools/llm_context_auditor.py`, and `pipelineguardian/tools/validation_strategy_reviewer.py` with explicit `RuntimeError("LLM returned empty response (None) ...")` instead of crashing with `AttributeError`.
- **Regression Tests Added:** `tests/test_api.py::test_audit_endpoint_llm_failures_return_503` and `test_audit_endpoint_malformed_ipynb_on_llm_returns_422`.
- **Verification Result:** Passed (`14 passed` in `tests/test_cli.py tests/test_api.py`; live uvicorn logs confirmed `503 Service Unavailable` and UI rendered `DEPENDENCY UNAVAILABLE`).

### Defect 2: Case-Sensitive `.PY` / `.IPYNB` File Extension Rejection
- **Description:** Uploading files with uppercase extensions (e.g., `TARGET.PY`, `MISSING_SOURCE.IPYNB`) returned `HTTP 400` from `/audit`, broke notebook routing in `load_source()`, and skipped client-side preview rendering in `AuditPage.tsx`.
- **Root Cause:** Extension checks used `.endswith(".ipynb")` / `.endswith(".py")` without lowercasing filenames.
- **Fix Implemented:** Lowercased filename/path checks in `pipelineguardian/api.py`, `pipelineguardian/tools/notebook_parser.py` (`load_source`), `frontend/src/pages/AuditPage.tsx` (`handleSourceFile`), and `frontend/src/api/auditClient.ts` (`runSimulatedPreviewAudit`).
- **Regression Test Added:** `tests/test_api.py::test_audit_endpoint_accepts_uppercase_extensions`.
- **Verification Result:** Passed.

### Defect 3: `AttributeError` Crash on Notebook Cells Missing `"source"` or `"cell_type"`
- **Description:** Uploading a syntactically valid JSON `.ipynb` whose cell object omitted `"source"` raised an unhandled `AttributeError: source` (`422 Could not parse or audit source file: source`).
- **Root Cause:** `parse_notebook()` accessed `cell.source` and `c.cell_type` directly via `nbformat` attribute lookup rather than safe `.get()` defaults.
- **Fix Implemented:** Updated `_execution_order()` to check `c.get("cell_type") == "code"` and `parse_notebook()` in `pipelineguardian/tools/notebook_parser.py` to normalize `cell.get("source")` (`None` -> `""`, `list` -> joined `str`).
- **Regression Test Added:** `tests/test_api.py::test_audit_endpoint_missing_cell_source_degrades_gracefully`.
- **Verification Result:** Passed.

### Defect 4: Missing Source Reset Control & Same-File Re-Upload Block in Audit Playground UI
- **Description:** Users had a `Clear` button for optional CSV datasets, but no `Clear` button to reset an uploaded source file back to the empty state; additionally, HTML `<input type="file">` did not clear `e.target.value`, preventing re-selection of an identically named updated file.
- **Root Cause:** `AuditPage.tsx` lacked `handleResetSource()` and did not reset `e.target.value = ""` inside file input `onChange` handlers.
- **Fix Implemented:** Added `handleResetSource()` + `Clear` button on the source dropzone (consistent with CSV dropzone styling) and cleared `e.target.value = ""` on both `sourceInputRef` and `dataInputRef` in `frontend/src/pages/AuditPage.tsx`.
- **Verification Result:** Verified via Edge CDP (`clearedState: true` followed by re-upload and audit execution) and `npm.cmd run build` (`0` TypeScript/Vite errors).

### Defect 5: Untracked TypeScript Build Info Artifact (`frontend/tsconfig.tsbuildinfo`)
- **Description:** `git status --short` reported `frontend/tsconfig.tsbuildinfo` as untracked after running `tsc -b`.
- **Root Cause:** `.gitignore` lacked `*.tsbuildinfo`.
- **Fix Implemented:** Added `*.tsbuildinfo` to `.gitignore`.
- **Verification Result:** Confirmed `frontend/tsconfig.tsbuildinfo` is ignored in `git status --short`.

---

## E. Remaining Issues, Limitations & Risks

1. **Pre-existing Failing Test (`tests/test_phase10_runner_safety.py::test_architecture_specificity_and_preflight`):** Fails whenever the gitignored external Yang corpus (`eval/yang_corpus/notebooks/`) is not downloaded locally (**verified fact**). Risk: CI pipelines on fresh clones will fail `pytest` unless external notebooks are provisioned or the test fixture is made self-contained/skipped cleanly when the external corpus is absent.
2. **Backend `requirements.txt` Completeness & Pin Drift:** `requirements.txt` omits `httpx` (needed by `tests/test_api.py`) and `scipy` (needed by `tests/test_statistics_reproducibility.py`), and pins older versions (`pandas==2.3.3`, `fastapi==0.111.0`, `langchain-core==0.2.43`) than those currently installed in Python `3.13.14` (**verified fact**). Risk: running tests or clean installs in a strict fresh venv from `requirements.txt` alone fails on `TestClient`/`scipy` imports or package resolution until updated.
3. **Isolated `eval/learned_detector/tests/` Dependencies:** 8 of 11 test files fail pytest collection without installing `eval/learned_detector/requirements.txt` + `joblib` (**verified fact**).
4. **Live Groq API Connectivity Blocked in Session:** Live calls to `llm_only`, `llm_with_context`, and `hybrid` returned `Connection error.` from the backend in this environment (**verified fact**), so live non-mocked Groq inference could not be re-verified end-to-end during QA (though `503` error propagation was verified end-to-end).
5. **Known Parser & CLI Boundaries:**
   - Multi-line notebook cell magics (e.g., `%%bash` with non-Python body lines) only comment the first line and fail `ast.parse` (`HTTP 422` / CLI exit `2`).
   - CLI `audit <path>` accepts non-`.py`/`.ipynb` filenames (e.g., `.txt`) and attempts AST parsing on their contents instead of rejecting unsupported extensions like the API does.
   - `python -m eval.eval` updates line 3 encoding in `eval/results.md` on run (`--` em-dash normalization).

---

## F. Files Changed During QA

| File | Reason for Change |
|---|---|
| `pipelineguardian/api.py` | Pre-validate file/AST parsing (`422`), broaden `_is_llm_dependency_error()` + `requires_llm` error classification to `503`, and normalize `.PY`/`.IPYNB` extension checks. |
| `pipelineguardian/tools/notebook_parser.py` | Safely read `cell.get("cell_type")` and `cell.get("source")` so missing/null cell source degrades cleanly instead of `AttributeError`; case-insensitive `.ipynb` detection. |
| `pipelineguardian/tools/llm_only_auditor.py` | Raise explicit `RuntimeError` when `llm.invoke()` returns `None` instead of crashing with `AttributeError`. |
| `pipelineguardian/tools/llm_context_auditor.py` | Raise explicit `RuntimeError` when `llm.invoke()` returns `None`. |
| `pipelineguardian/tools/validation_strategy_reviewer.py` | Raise explicit `RuntimeError` when `llm.invoke()` returns `None`. |
| `frontend/src/pages/AuditPage.tsx` | Case-insensitive `.ipynb`/`.py` preview routing, `Clear` reset button on source dropzone, and `e.target.value = ""` reset on file inputs. |
| `frontend/src/api/auditClient.ts` | Case-insensitive `.ipynb` detection in `runSimulatedPreviewAudit()`. |
| `tests/test_api.py` | Added 4 regression tests covering uppercase extensions, missing cell `source`, malformed `.ipynb` on `llm_only` (`422`), and LLM/network/empty-response `503` handling. |
| `.gitignore` | Added `*.tsbuildinfo` to ignore generated TypeScript incremental build caches. |
| `eval/results.md` | Automatically rewritten by running `python -m eval.eval` verification (em-dash normalization on line 3; `.git/index.lock` read-only inside sandbox prevented `git checkout`). |
| `PIPELINEGUARDIAN_QA_REPORT.md` | Created this Engineering QA & Release Verification Report. |

*(Pre-existing uncommitted worktree changes prior to QA in `frontend/*` and `docs/submission/screenshots/*` were preserved untouched.)*

---

## G. Final Release Assessment

**Recommendation: Ready with documented limitations.**

**Basis:**
- **Production Core Is Verified:** Deterministic preprocessing and reproducibility detectors (`eval/eval.py`: Precision `1.0`, Recall `1.0`, F1 `1.0`, `TP=21, FP=0, FN=0`), CLI subcommands and JSON output, FastAPI `/health`, `/capabilities`, `/audit`, frontend Vite/TypeScript build (`0` errors), and live Edge CDP browser workflows (`.ipynb`/`.py`/`.csv` upload, line-level findings display, partial audit reporting, source reset, and `503` dependency error display) all passed after final QA fixes.
- **Safety & Hygiene Verified:** Zero committed secrets in tracked files or Git history; `269/270` tests in `tests/` pass cleanly.
- **Conditions for Team Leader Before Tagging Release:**
  1. Provision `eval/yang_corpus/notebooks/` or update `tests/test_phase10_runner_safety.py::test_architecture_specificity_and_preflight` in CI if green builds on fresh clones are required.
  2. Add `httpx` and `scipy` to `requirements.txt` (or a `requirements-dev.txt`) and test a clean PyPI `pip install` in a networked environment to validate pinned dependency resolution on Python `3.13`.
  3. Verify one live Groq `200 OK` round-trip (`llm_only`, `llm_with_context`, `hybrid`) from an environment with outbound access to `api.groq.com`.
