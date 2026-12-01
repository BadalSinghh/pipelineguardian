# Phase 10 Discrepancy Resolution Report

**Audit Date:** 2026-12-01  
**Audited Target Baseline:** `origin/main` at commit `d150607` (*Merge pull request #6 from AkshatAnand007/teammate-3*)  
**Local Working Tree Branch at Time of Audit:** `exp/learned-detector` at `5c3f54a` (1 local commit ahead of `origin/exp/learned-detector` `f3c18be`; local `main` is at `8eda13a`, behind `origin/main` by 18 commits). No branches were switched and no frozen artifacts or detector code were modified.

---

## Executive Summary of Discrepancies

| # | Discrepancy | Status | Authoritative Source(s) |
|---|---|---|---|
| **1** | `eval/phase10_common_evaluation_report.md` §5 lists 11 notebook IDs absent from `eval/phase10_common_evaluation.json` | **RESOLVED** | `eval/phase10_common_evaluation.json` (`population.common_notebook_ids`), verified 1:1 against `eval/phase10_checkpoint.json` |
| **2** | `eval/phase10_validation_report.md` §4.1 swaps/misreports per-architecture `success` and `deferred_oversized` run counts (plus §2/§4.4/§5 errors) | **RESOLVED** | `eval/phase10_checkpoint.json` (860 records) & `eval/phase10_corpus_reconciliation_report.md` |
| **3** | `eval/phase10_publication_tables.md` Table 5 conflicts with `eval/phase10_full_benchmark_results.json`, and Markdown vs. LaTeX Table 5 disagree on `Rule-Only` | **RESOLVED** | `eval/phase10_full_benchmark_results.json` (recomputed 1:1 from `eval/phase10_checkpoint.json` + `eval/yang_corpus/ground_truth/ground-truth.csv`) |
| **4** | `eval/phase10_paper_integration.md` names `qwen-2.5-coder-32b` / `Qwen 2.5 Coder 32B`, claims an `8,192-token` context ceiling, and misdescribes `llm_with_context` and `hybrid` | **PARTIALLY RESOLVED** *(context-window vs. rate-limit distinction resolved; exact per-request API token counts **UNRESOLVED** because never logged)* | `pipelineguardian/llm_config.py`, `eval/phase10_benchmark_runner.py`, `eval/phase10_checkpoint.json`, `eval/phase10_llm_call_log.jsonl` |
| **5** | `origin/main:README.md` contains stale claims (`20 fixtures`, `TP=9`, `Llama 3.3 70B`, production vs. research tool scope, unclosed code fence) | **RESOLVED** | `eval/expected.json`, `eval/results.md`, `pipelineguardian/llm_config.py`, `pipelineguardian/agent.py`, `pipelineguardian/cli.py`, `pipelineguardian/api.py`, `docs/submission/test_run_output.txt` |

---

## Discrepancy 1: Common Evaluation Report Contains 11 Notebook IDs Absent from JSON

**Status:** **RESOLVED**

### Findings & Root Cause
- `eval/phase10_common_evaluation.json` (`population.common_notebook_ids`) contains **62** notebook IDs. Independent set-intersection over all 86 manifest notebooks in `eval/phase10_checkpoint.json` (requiring `1/1` success for `rule_only` and `3/3` success for `llm_only`, `llm_with_context`, and `hybrid`) yields **62** notebooks that match `population.common_notebook_ids` **100% identically**.
- `eval/phase10_common_evaluation_report.md` §5 (*Complete Roster of the 62 Common Notebook IDs*) also lists 62 entries, **but 11 of them are completely absent from the JSON, absent from `eval/phase10_checkpoint.json`, absent from `eval/phase9_manifest.json`, absent from `eval/yang_corpus/ground_truth/ground-truth.csv`, and absent from `eval/yang_corpus/notebooks/` on disk**.
- Only 1 of the 11 (`2021-09-16/nb_1449.py`) shares a notebook number with a real corpus entry—and that real entry is `GitHub-data/notebooks/2021-09-02/nb_1449.py` (51,329 chars), which was **excluded at pre-benchmark manifest curation** (> 28,000 char limit).
- The 11 erroneous IDs are therefore a **report-generation / manual-transcription hallucination** in `phase10_common_evaluation_report.md` §5, while the JSON and all metric/statistical calculations ($N=62$) remain unaffected.

### Table of All 11 Erroneous IDs in `phase10_common_evaluation_report.md` §5

| # in Report §5 | Erroneous ID in Report | Present in GT CSV / Manifest / Checkpoint / Disk? | Status / Evidence | Recommended Correction |
|---:|---|---|---|---|
| 26 | `GitHub-data/notebooks/2021-09-12/nb_3025.py` | No / No / No / No | Fabricated/hallucinated ID; never existed in Yang GT or checkpoint | Replace with missing JSON IDs (below) |
| 27 | `GitHub-data/notebooks/2021-09-12/nb_3053.py` | No / No / No / No | Fabricated/hallucinated ID; never existed in Yang GT or checkpoint | Replace with missing JSON IDs |
| 32 | `GitHub-data/notebooks/2021-09-15/nb_1583.py` | No / No / No / No | Fabricated/hallucinated ID; never existed in Yang GT or checkpoint | Replace with missing JSON IDs |
| 33 | `GitHub-data/notebooks/2021-09-15/nb_3583.py` | No / No / No / No | Fabricated/hallucinated ID; never existed in Yang GT or checkpoint | Replace with missing JSON IDs |
| 34 | `GitHub-data/notebooks/2021-09-15/nb_660.py` | No / No / No / No | Fabricated/hallucinated ID; never existed in Yang GT or checkpoint | Replace with missing JSON IDs |
| 35 | `GitHub-data/notebooks/2021-09-16/nb_1449.py` | No / No / No / No | Wrong date; real `2021-09-02/nb_1449.py` was excluded as oversized (51,329 chars) | Remove & restore valid JSON IDs |
| 36 | `GitHub-data/notebooks/2021-09-16/nb_1551.py` | No / No / No / No | Fabricated/hallucinated ID; never existed in Yang GT or checkpoint | Replace with missing JSON IDs |
| 37 | `GitHub-data/notebooks/2021-09-16/nb_1834.py` | No / No / No / No | Fabricated/hallucinated ID; never existed in Yang GT or checkpoint | Replace with missing JSON IDs |
| 38 | `GitHub-data/notebooks/2021-09-16/nb_210.py` | No / No / No / No | Fabricated/hallucinated ID; never existed in Yang GT or checkpoint | Replace with missing JSON IDs |
| 39 | `GitHub-data/notebooks/2021-09-16/nb_2109.py` | No / No / No / No | Fabricated/hallucinated ID; never existed in Yang GT or checkpoint | Replace with missing JSON IDs |
| 62 | `GitHub-data/notebooks/2021-09-30/nb_71.py` | No / No / No / No | Fabricated/hallucinated ID; never existed in Yang GT or checkpoint | Replace with missing JSON IDs |

### The 11 Valid JSON IDs Omitted from `phase10_common_evaluation_report.md` §5
Every one of these 11 IDs has `rule_only: ['success']` and `['success', 'success', 'success']` across `llm_only`, `llm_with_context`, and `hybrid` in `eval/phase10_checkpoint.json`:
1. `GitHub-data/notebooks/2021-09-10/nb_2760.py`
2. `GitHub-data/notebooks/2021-09-10/nb_322.py`
3. `GitHub-data/notebooks/2021-09-10/nb_627.py`
4. `GitHub-data/notebooks/2021-09-12/nb_125.py`
5. `GitHub-data/notebooks/2021-09-12/nb_1942.py`
6. `GitHub-data/notebooks/2021-09-13/nb_959.py`
7. `GitHub-data/notebooks/2021-09-14/nb_100.py`
8. `GitHub-data/notebooks/2021-09-15/nb_3436.py`
9. `GitHub-data/notebooks/2021-09-16/nb_318.py`
10. `GitHub-data/notebooks/2021-09-17/nb_1585.py`
11. `GitHub-data/notebooks/2021-09-25/nb_1162.py`

### Authoritative Artifact Statement
`eval/phase10_common_evaluation.json` (`population.common_notebook_ids`, count = **62**) is authoritative because it was generated programmatically from `eval/phase10_checkpoint.json` and matches the exact 4-condition `all-success` intersection. Corrected copy saved to `audit/corrected/phase10_common_evaluation_report.md`.

---

## Discrepancy 2: Validation Report Swaps Per-Architecture Success / Deferred Counts

**Status:** **RESOLVED**

### Findings
Recomputing run counts directly from `eval/phase10_checkpoint.json` (860 total keys) confirms `eval/phase10_corpus_reconciliation_report.md` §2 is exact, while `eval/phase10_validation_report.md` §4.1 (lines 84–87) misreports all three LLM conditions (`228/30` came from `hybrid` and was placed on `llm_only`, while `222/36` and `201/57` match no condition in the checkpoint, even though their row totals coincidentally still sum to `737` success and `123` deferred).

### Verified Per-Architecture Run-Record Accounting

| Architecture | Planned Runs | Report §4.1 Claim (Success / Deferred / Failed) | Authoritative Checkpoint Count (Success / Deferred / Failed) | Exact Checkpoint Breakdown (Preflight 7k ITPM / Runtime 429 OTPM) | Total Verified |
|---|---:|---|---|---|---|---:|
| `rule_only` | 86 ($K=1$) | 86 / 0 / 0 | **86 / 0 / 0** | 0 / 0 | **86** |
| `llm_only` | 258 ($K=3$) | ~~228 / 30 / 0~~ *(WRONG)* | **216 / 42 / 0** | 21 / 21 | **258** |
| `llm_with_context` | 258 ($K=3$) | ~~222 / 36 / 0~~ *(WRONG)* | **207 / 51 / 0** | 24 / 27 | **258** |
| `hybrid` | 258 ($K=3$) | ~~201 / 57 / 0~~ *(WRONG)* | **228 / 30 / 0** | 21 / 9 | **258** |
| **Total** | **860** | 737 / 123 / 0 | **737 / 123 / 0** | **66 / 57** | **860** |

### Additional Errors Found in `eval/phase10_validation_report.md`
1. **§1 & §2 & §3 (Stale Test Suite Snapshot & Non-Existent Test Filenames):** Reports `160 / 161` failing on `788 == 860`, and §2 lists 7 test files that do not exist anywhere in git history (`test_analysis_rules.py`, `test_ast_utils.py`, `test_ast_visitor.py`, `test_detector.py`, `test_leak_patterns.py`, `test_mcp_server.py`, `test_preflight_budget.py`). At PR #4 (`36def7d`), line 141 of `tests/test_phase10_resume_guard.py` had already been updated to `assert len(data) == 860`, and at `origin/main` (`d150607`) the test suite contains 23 test files (**237 passed, 0 failed** per `docs/submission/test_run_output.txt`).
2. **§4.1 (line 89):** Lists checkpoint keys `run_idx` and `metadata` — actual keys are `run_index`, `timestamp`, `latency_s`, `model`, `provider`, `prompt_version`, `attempts`.
3. **§4.4 (lines 105–108):** Lists `eval/ground-truth.csv`, columns `nb_id,pre,overlap,multi`, and `"Binary values (0 or 1)"`. Actual file is `eval/yang_corpus/ground_truth/ground-truth.csv`, header `nb,model,pre,overlap,multi,`, containing `'Y'`, `'Y (...)'`, `'N'`, and 34 blank cells.
4. **§5 (Reproducibility Snippet):** Accesses `d['population']['common_count']` and `d['results']` — actual keys in `eval/phase10_common_evaluation.json` are `d['population']['common_scored_count_N']` and `d['architecture_metrics_common_N62']`.

Corrected copy saved to `audit/corrected/phase10_validation_report.md`.

---

## Discrepancy 3: Publication Table 5 Conflicts with Full Benchmark JSON & Markdown/LaTeX Disagree

**Status:** **RESOLVED**

### Authoritative Verification
Metrics in `eval/phase10_full_benchmark_results.json` (`conditions.<cond>.metrics`) were **independently recomputed from scratch** from `eval/phase10_checkpoint.json` (860 records) and `eval/yang_corpus/ground_truth/ground-truth.csv` (`binarize(v) = v.strip().upper().startswith("Y")`). Every single count and metric matched `phase10_full_benchmark_results.json` identically:
- **Scoring & Averaging Conventions:**
  - Positive class: `True` (`binarize(v)`).
  - Majority vote ($K=3$): `votes.count(True) > 1` (i.e., $\ge 2/3$ runs positive); a notebook is scored for an architecture iff all required runs (`1` for `rule_only`, `3` for LLM conditions) have `status == "success"`.
  - Zero-denominator rule: $P = 0.0$ if $\text{TP}+\text{FP}=0$; $R = 0.0$ if $\text{TP}+\text{FN}=0$; $F_1 = 0.0$ if $P+R=0$.
  - Macro-$F_1$: unweighted arithmetic mean $\frac{1}{3}(F_{1,\text{pre}} + F_{1,\text{overlap}} + F_{1,\text{multi}})$ computed from rounded/exact category F1s (both yield identical 4-decimal values here).

### Authoritative Source-of-Truth Table: Unconstrained Populations (`eval/phase10_full_benchmark_results.json`)
*Warning: Populations $N$ differ due to token-limit deferrals; not valid for head-to-head comparison.*

| Architecture | Scored $N$ | `pre` $F_1$ (P / R) [TP/FP/FN/TN] | `overlap` $F_1$ (P / R) [TP/FP/FN/TN] | `multi` $F_1$ (P / R) [TP/FP/FN/TN] | Macro-$F_1$ |
|---|---:|---|---|---|---:|
| `rule_only` | 86 | 0.6250 (0.7692 / 0.5263) [10/3/9/64] | 0.1667 (0.2000 / 0.1429) [1/4/6/75] | 0.4324 (0.8889 / 0.2857) [8/1/20/57] | **0.4080** |
| `llm_only` | 65 | 0.7347 (0.5806 / 1.0000) [18/13/0/34] | 0.0000 (0.0000 / 0.0000) [0/7/5/53] | 0.6296 (0.4857 / 0.8947) [17/18/2/28] | **0.4548** |
| `llm_with_context` | 63 | 0.7556 (0.6071 / 1.0000) [17/11/0/35] | 0.0000 (0.0000 / 0.0000) [0/4/4/55] | 0.7391 (0.5862 / 1.0000) [17/12/0/34] | **0.4982** |
| `hybrid` | 74 | 0.5000 (0.3333 / 1.0000) [18/36/0/20] | 0.0952 (0.0625 / 0.2000) [1/15/4/54] | 0.6897 (0.5556 / 0.9091) [20/16/2/36] | **0.4283** |

### Discrepancy Matrix (`eval/phase10_publication_tables.md` Table 5 & Table 4)

| Location in `phase10_publication_tables.md` | Old Markdown Value | Old LaTeX Value | Authoritative Value (`phase10_full_benchmark_results.json`) | Correction |
|---|---|---|---|---|
| Table 5 — `Rule-Only` ($N=86$) | Pre `0.6250 (0.7692/0.5263)`, Overlap `0.1667 (0.2000/0.1429)`, Multi `0.4324 (0.8889/0.2857)`, Macro `0.4080` | Pre `0.6667 (0.8889/0.5333)`, Overlap `0.0000 (0.0000/0.0000)`, Multi `0.3571 (0.8333/0.2273)`, Macro `0.3340` | **Matches Old Markdown** (`0.4080`) | Fix LaTeX Table 5 `Rule-Only` row to match JSON (`0.4080`). *(Note: old LaTeX row appears copied from an earlier $N=86$ run or draft where `0.6667/0.0000/0.3571` actually averages to `0.3413`, not even `0.3340`.)* |
| Table 5 — `LLM-Only` ($N=65$) | Pre `0.7083 (0.5484/1.0000)`, Overlap `0.0000`, Multi `0.6275 (0.4848/0.8889)`, Macro `0.4460` | Same wrong values | Pre **`0.7347 (0.5806/1.0000)`**, Overlap `0.0000`, Multi **`0.6296 (0.4857/0.8947)`**, Macro **`0.4548`** | Update both Markdown & LaTeX Table 5 |
| Table 5 — `LLM-with-Context` ($N=63$) | Pre `0.7391 (0.5862/1.0000)`, Overlap `0.0000`, Multi `0.7333 (0.5758/1.0000)`, Macro `0.4908` | Same wrong values | Pre **`0.7556 (0.6071/1.0000)`**, Overlap `0.0000`, Multi **`0.7391 (0.5862/1.0000)`**, Macro **`0.4982`** | Update both Markdown & LaTeX Table 5 |
| Table 5 — `Hybrid` ($N=74$) | Pre `0.5161 (0.3478/1.0000)`, Overlap `0.1000 (0.0625/0.2500)`, Multi `0.6786 (0.5429/0.9048)`, Macro `0.4300` | Same wrong values | Pre **`0.5000 (0.3333/1.0000)`**, Overlap **`0.0952 (0.0625/0.2000)`**, Multi **`0.6897 (0.5556/0.9091)`**, Macro **`0.4283`** | Update both Markdown & LaTeX Table 5 |
| Table 4 — Deferral counts & cap | `LLM-Only` deferred `10`→`65`; `LLM-w-Ctx` deferred `12`→`63`; `Hybrid` deferred `24`→`74`; `8,192-token cap` | `Preflight Deferred Oversized = 24` under `8,192-token cap` | **Notebook-level exclusions from 86:** `LLM-Only`: `21` (`7` preflight + `2` all-OTPM + `12` partial OTPM)→`65`; `LLM-w-Ctx`: `23` (`8` + `2` + `13`)→`63`; `Hybrid`: `12` (`7` + `1` + `4`)→`74`; Union excluded across $\ge 1$ LLM arch = **`24`** (`62` common). Caps: **7,000 ITPM** preflight / **1,000 OTPM** HTTP 429 | Update Table 4 Markdown & LaTeX |

*(Tables 1, 2, and 3 in `phase10_publication_tables.md` for $N=62$ were verified against `phase10_common_evaluation.json` and `statistical_results.json`: all $N=62$ confusion counts, metrics, raw $p$-values, and bootstrap CIs match, though Table 3 omits Holm/BH adjusted $p$-values and the `llm_with_context vs hybrid` / `llm_only vs hybrid` pairs.)*

Corrected copy saved to `audit/corrected/phase10_publication_tables.md`.

---

## Discrepancy 4: Paper Integration Document Has Incorrect Model Name, Token Ceiling, and Architecture Descriptions

**Status:** **PARTIALLY RESOLVED** *(model identifier, provider rate limits, and `max_tokens` resolved; exact per-request API token usage **UNRESOLVED** because never logged)*

### Verified Evidence
1. **Model Identifier:**
   - `pipelineguardian/llm_config.py:30–34`: `LLM_MODEL = "qwen/qwen3.8-27b"`, `LLM_PROVIDER = "groq"`, `LLM_TEMPERATURE = 0`, `LLM_MAX_TOKENS = 1500`, `LLM_RUNS_PER_NOTEBOOK = 3`. (Original pre-Sep-14 model was `llama-3.3-70b-versatile` in `ae2a9bd`; swapped in `dc1eba2`.)
   - `eval/phase10_checkpoint.json`: all **860/860** records log `"model": "qwen/qwen3.8-27b"`, `"provider": "groq"`, `"prompt_version": "v1"`.
   - `eval/phase10_llm_call_log.jsonl`: all **792/792** lines log `"model": "qwen/qwen3.8-27b"`.
   - `eval/phase10_paper_integration.md` (§4.2, §4.4, §6.3) erroneously names `qwen-2.5-coder-32b` / `Qwen 2.5 Coder 32B` (and `phase10_handover_package.md` says `Qwen 32B`). **Correction:** replace with **`qwen/qwen3.8-27b`**.
2. **Provider Rate Limits vs. Model Context Window (`8,192` Claim):**
   - `8,192-token context ceiling` appears **nowhere** in `pipelineguardian/` or `eval/phase10_benchmark_runner.py`.
   - `eval/phase10_benchmark_runner.py` enforces two manifest/preflight limits and encounters one runtime provider limit:
     - **Manifest raw character cap:** `CHAR_LIMIT_PROXY = 28000` (excluded `2021-09-02/nb_1449.py` at 51,329 chars).
     - **Preflight rate-limit proxy:** `GROQ_ON_DEMAND_ITPM_LIMIT = 7000` (Groq on-demand **Input Tokens Per Minute** rate limit from HTTP 413 telemetry, estimated conservatively as `int(len(prompt) / 3.0)`, plus explicit override `nb_id == "GitHub-data/notebooks/2021-09-27/nb_3449.py"`). Deferred **66** runs (`21` `llm_only`, `24` `llm_with_context`, `21` `hybrid`).
     - **Runtime provider rate limit:** Groq HTTP 429 **Output Tokens Per Minute (`OTPM`) Limit `1000`**. Deferred **57** runs (`21` `llm_only`, `27` `llm_with_context`, `9` `hybrid`).
   - **Important distinction:** `7,000 ITPM` and `1,000 OTPM` are **Groq on-demand per-minute rate limits**, **not** the architectural context window of `qwen/qwen3.8-27b`.
3. **Per-Request Token Cap & Unlogged Usage (UNRESOLVED Telemetry):**
   - Configured per-request output generation cap: `LLM_MAX_TOKENS = 1500` (`pipelineguardian/llm_config.py:33`, passed to `ChatGroq(..., max_tokens=1500)`). No prompt truncation was applied; oversized prompts were deferred rather than truncated.
   - **UNRESOLVED:** Actual prompt and completion token counts returned by Groq API responses were **not** logged in `eval/phase10_llm_call_log.jsonl` or `eval/phase10_checkpoint.json` (only `latency_s`, `status`, `error`, and preflight character estimates on deferred runs exist). Therefore, exact token consumption or dollar-cost comparisons **cannot** be verified or reported.
4. **Additional Factual Errors in `eval/phase10_paper_integration.md`:**
   - **§1 & §2.1:** Cites `Yang et al. (2021)` → `eval/yang_corpus/README.md` & `phase10_methodology.md` §1.1 cite **2022** (`ESEC/FSE 2022`).
   - **§2.2:** Claims `nb_334` had `"invalid Python syntax"` → actual error was **malformed JSON encoding** (`NotJSONError` / `JSONDecodeError`).
   - **§4.1:** Claims `rule_only` builds a `"dataflow dependency graph"` → false; rules use AST walking + line-number ordering + string/regex checks.
   - **§4.3:** Claims `llm_with_context` injects `"flagged AST warnings"` → false; `context_builder.py` obeys an enforced import ban and injects facts only (`split_call_lines`, `fit_transform_call_sites`, schema signals).
   - **§4.4 & §5.2 Finding 5:** Falsely claims `hybrid` routes only when `rule_only` flags suspected leakage (0 calls otherwise) and attributes the 32 `pre` FPs to rule-triggered routing. Actual code runs `llm_context_auditor` unconditionally on every notebook (`categories_only=[OVERLAP, MULTI_TEST]`). See Cross-Check #8 below.
   - **§7:** Cites `eval/ground-truth.csv` (actual path: `eval/yang_corpus/ground_truth/ground-truth.csv`) and describes `792 API calls` (actual: 774 unique LLM run keys + 18 retry entries = 792 log lines: 651 `success`, 123 `deferred_oversized`, 18 `failed` retries).

Corrected copy saved to `audit/corrected/phase10_paper_integration.md`.

---

## Discrepancy 5: `README.md` Contains Stale & Unsupported Claims

**Status:** **RESOLVED**

### Line-by-Line Audit of `origin/main:README.md`

| Line(s) | Stale / Unsupported Claim in `origin/main:README.md` | Verified Repository Evidence | Recommended Replacement / Action |
|---|---|---|---|
| **42–45** | Unclosed ` ```python ` fenced code block | Swallows prose L46–L78 in Markdown renderers until ` ```text ` on L79 | Add closing ` ``` ` after L44 |
| **27–49, 58, 366–374** | Lists `Overlap Leakage`, `Multi-Test Leakage`, `Missing or unpinned dependencies`, and demo files (`12_group_leak_random_split.py`, `19_multitest_repeated_peek.py`) without distinguishing production CLI/API from research harness | `agent.py` (used by `cli.py` & `api.py`) runs `leakage_detector`, `reproducibility_checker`, `schema_inspector`, and `validation_strategy_reviewer`—it does **not** run `overlap_detector` or `multitest_detector` (research-only in `conditions.py`). Also `api.py` passes `project_dir=None` (no `requirements.txt` check via API/demo), and `12_group_leak_random_split.py` produces 0 issues without `--data` CSV | Explicitly separate **Production CLI/API scope** vs. **4-Architecture Research Harness (`conditions.py`)**, and note `--data` requirement for `12_group_leak_random_split.py` |
| **129–133** | Describes `hybrid` as *"selective LLM escalation"* without noting research-only status | `hybrid_router.py` runs only in `conditions.py`, escalates `OVERLAP`/`MULTI_TEST` unconditionally, and had the `categories_only` filtering bug in Phase 10 | Clarify `hybrid` is a research condition in `conditions.py` |
| **190** | *"The current corpus contains **20 fixtures**"* | `eval/expected.json` and `eval/synthetic_notebooks/` contain **40 fixtures** (`01_...` to `40_...`, expanded in `b52a2f4`) | Update to **40 fixtures** (note fixture `39` quirk) |
| **215** | *"TP=9 FP=0 FN=0"* | `eval/results.md` reports **`TP=21, FP=0, FN=0`** across the 40 fixtures (`Precision: 1.0, Recall: 1.0, F1: 1.0`) | Update to **`TP=21 FP=0 FN=0`** |
| **220–236** | Describes Yang corpus harness without noting Phase 10 completion ($N=86$ eligible, $N=62$ common) or gitignored `notebooks/` | `eval/phase10_common_evaluation.json` + `.gitignore` | Summarize Phase 10 ($N=86$ eligible / $N=62$ common) and note external `notebooks/` is gitignored |
| **251–258** | Lists CLI exit codes `0` and `1` only | `pipelineguardian/cli.py:72` returns exit code **`2`** on audit exception | Add `2 → audit execution error` |
| **289** | Under `## Stack`: `Llama 3.3 70B` | Contradicts L153 (`qwen/qwen3.8-27b`) and `pipelineguardian/llm_config.py:30` (`LLM_MODEL = "qwen/qwen3.8-27b"`) | Update to `Qwen 3.8 27B (qwen/qwen3.8-27b)` |
| **327** | `pip install -r requirements.txt` presented as complete setup | `requirements.txt` omits `scipy` (hard-imported by `eval/run_statistical_evaluation.py`) and `httpx` (required by `fastapi.testclient.TestClient` in `tests/test_api.py`) | Add note (or recommend adding `scipy` and `httpx` to `requirements.txt` in Teammate 4 QA) |
| **392–393** | Trailing stray ` ``` ` code block | Empty fenced code block at EOF | Remove stray ` ``` ` |
| *(omission)* | No mention of `eval/learned_detector/` status | `eval/learned_detector/` exists on `origin/main` (v1/v2) as an isolated experimental artifact, not integrated into CLI/API | Add brief note clarifying `eval/learned_detector/` is experimental/research-only and not part of production CLI/API |

Corrected copy saved to `audit/corrected/README.md`.

---

## Mandatory Cross-Checks (1–8)

1. **Population & Run-Record Accounting:** 100 Yang GT rows → 14 pre-benchmark exclusions (13 AST syntax errors + 1 raw >28,000-char file `nb_1449.py`) → **86** manifest notebooks (`eval/phase9_manifest.json`) → **860** total checkpoint runs (`86×1 + 86×3×3`) = **737** `success` + **123** `deferred_oversized` (`66` preflight 7k ITPM + `57` Groq 429 1k OTPM) + **0** `failed`.
2. **Notebooks vs. Run Records:** `86` notebooks vs. `860` run records (`258` per LLM condition, `86` for `rule_only`); `62` common notebooks vs. `62×1 + 62×3×3 = 620` scored common runs. Never conflated.
3. **Common Intersection:** Verified via Python set intersection on `phase10_checkpoint.json` that `phase10_common_evaluation.json` uses the exact 62-notebook intersection where all 4 conditions achieved `1/1` or `3/3` `success`.
4. **Deferred Oversized Exclusions:** `deferred_oversized` notebooks are excluded from scoring for that condition (never scored as `False` negatives/positives—unlike the obsolete Sep 14 `yang_results_llm_only.json` run).
5. **Statistical Alignment:** `eval/statistical_results.json` reconciles 100% (`matches_phase10_common_evaluation: true`, 0 mismatches) on the identical $N=62$ common set and binarization rules.
6. **Token-Level Cost Claims:** **UNRESOLVED / NOT LOGGED**—`phase10_llm_call_log.jsonl` logs no API token counts. Reports must NOT claim measured token consumption or dollar savings.
7. **Real-World Reproducibility Corpus & Cohen's Kappa:** `eval/real_world_reproducibility/ground_truth.json` has `0` notebooks; `annotator2_labels.json` does not exist; `agreement_results.json` records `NOT RUN`. **Zero reports may claim a real-world reproducibility corpus evaluation or Cohen's kappa.**
8. **Hybrid Preprocessing FP Mechanism (Proven vs. Suspected):**
   - **Causally Proven:** In `N=62`, `rule_only` produces `9 TP + 1 FP` on `pre`, and `hybrid_router.run_hybrid()` keeps 100% of `rule_only` `pre` positives (`10/10`) while unconditionally calling `llm_context_auditor.run(..., categories_only=[OVERLAP, MULTI_TEST])`. Neither `validation_strategy_reviewer` (`df=None`), `reproducibility_checker`, `overlap_detector`, `multitest_detector`, nor `target_column_in_feature_list` (`Category.OTHER`) can emit `Category.PREPROCESSING`. Therefore, the extra **31 FPs** (and **7 TPs**) on `pre` in `hybrid` came from `llm_context_auditor.run()` emitting `Category.PREPROCESSING` findings that neither `llm_context_auditor.run()` nor `hybrid_router.run_hybrid()` filtered out, combined with `_build_prompt()` keeping `fit_transform_call_sites` in the context block and `"preprocessing"` in the prompt footer and Pydantic schema.
   - **Code-Level Suspected Mechanism (not causally proven via re-execution):** Why `hybrid` predicted `pre=True` on **48/62** notebooks (unanimous 3/3 votes on all 48, including 15 negative notebooks where both `llm_only` and `llm_with_context` predicted `pre=False`) is suspected to be because omitting the strict `Preprocessing leakage` definition from `_build_category_list()` while leaving `"preprocessing"` in the footer/schema and `fit_transform_call_sites` in the context removed the model's negative boundary criteria. Because raw `LLMFinding` text/reasoning was not saved in `phase10_checkpoint.json` and live API reruns are prohibited, this behavioral trigger remains a strongly supported **code-level suspected mechanism**.
