# Phase 10 Source of Truth

**Authoritative Git Baseline:** `origin/main` (`d150607`)  
**Verification Basis:** Recomputed and cross-checked directly from `eval/phase10_checkpoint.json`, `eval/phase10_common_evaluation.json`, `eval/phase10_full_benchmark_results.json`, `eval/statistical_results.json`, `eval/phase9_manifest.json`, `eval/phase10_llm_call_log.jsonl`, `eval/yang_corpus/ground_truth/ground-truth.csv`, and `pipelineguardian/llm_config.py`.

---

## 1. Canonical Model & Execution Configuration

| Parameter | Authoritative Value | Source |
|---|---|---|
| `LLM_MODEL` | `qwen/qwen3.8-27b` | `pipelineguardian/llm_config.py:30`, `phase10_checkpoint.json` (860/860), `phase10_llm_call_log.jsonl` (792/792) |
| `LLM_PROVIDER` | `groq` | `pipelineguardian/llm_config.py:31`, `phase10_checkpoint.json` (860/860) |
| `LLM_TEMPERATURE` | `0` | `pipelineguardian/llm_config.py:32` |
| `LLM_MAX_TOKENS` | `1500` *(per-request max output tokens)* | `pipelineguardian/llm_config.py:33` |
| `LLM_RUNS_PER_NOTEBOOK` | `3` *(1 for `rule_only`)* | `pipelineguardian/llm_config.py:34` |
| `PROMPT_VERSION` / `CONTEXT_SCHEMA_VERSION` | `v1` / `v1` | `pipelineguardian/llm_config.py:35–36` |
| Manifest Raw Char Cap | `28,000` chars (`CHAR_LIMIT_PROXY`) | `eval/phase10_benchmark_runner.py:42` |
| Preflight Rate-Limit Proxy | `7,000` ITPM (`GROQ_ON_DEMAND_ITPM_LIMIT`), estimated as `int(len(prompt) / 3.0)` + explicit `nb_3449.py` rule | `eval/phase10_benchmark_runner.py:57–58, 134–144` |
| Runtime Provider Rate Limit | Groq HTTP 429 `OTPM` limit = `1,000` output tokens/min | `eval/phase10_checkpoint.json` (`deferred_oversized` `reason` field) |
| Request Pacing | `25` seconds (`PACING_DELAY_SEC`) | `eval/phase10_benchmark_runner.py:54` |
| Actual Token Telemetry | **Not Logged** *(only latency, status, error, and preflight estimates exist)* | `eval/phase10_llm_call_log.jsonl` |
| Experiment Freeze Status (`eval/experiment_config.yaml`) | **UNFROZEN** *(real-world corpus 0 notebooks; agreement NOT RUN)* | `eval/experiment_config.yaml:7`, `eval/real_world_reproducibility/agreement_results.json` |

---

## 2. Canonical Population & Run-Record Accounting (Notebooks vs. Runs)

### 2.1 Corpus Filtering Flow (Notebook Counts)
- **Raw Yang Ground-Truth Rows:** **100 notebooks** (`eval/yang_corpus/ground_truth/ground-truth.csv`, columns `nb,model,pre,overlap,multi,`; raw `pre`: 20 `Y*`/46 `N*`/34 blank; `overlap`: 8 `Y*`/58 `N*`/34 blank; `multi`: 32 `Y*`/34 `N*`/34 blank; `model`: 65 `Y*`/35 `N*`).
- **Pre-Benchmark Exclusions:** **14 notebooks** (13 AST syntax errors + 1 raw >28,000-char file `GitHub-data/notebooks/2021-09-02/nb_1449.py`, 51,329 chars).
- **Non-Destructive Repair:** `GitHub-data/notebooks/2021-09-09/nb_334.py` routed via `resolve_notebook_path()` to `eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb` (original malformed JSON untouched).
- **Eligible Manifest Population:** **86 notebooks** (`eval/phase9_manifest.json`, `n_shared_intersection: 86`).
- **Common Scored Population ($N$):** **62 notebooks** (`eval/phase10_common_evaluation.json`, `population.common_scored_count_N: 62`). **24 notebooks** were excluded from the common set due to $\ge 1$ `deferred_oversized` run in at least one LLM architecture.

### 2.2 Per-Architecture Notebook vs. Run-Record Accounting (`eval/phase10_checkpoint.json`)

| Architecture | Planned Runs | Run Success | Run Deferred (Preflight 7k ITPM / Runtime 429 OTPM) | Run Failed | Scored Notebooks (All Runs OK) | Excluded Notebooks (All-Preflight / All-OTPM / Partial-OTPM) |
|---|---:|---:|---|---:|---:|---|
| `rule_only` | **86** (1/nb) | **86** | **0** (0 / 0) | 0 | **86** | **0** (0 / 0 / 0) |
| `llm_only` | **258** (3/nb) | **216** | **42** (21 / 21) | 0 | **65** | **21** (7 / 2 / 12) |
| `llm_with_context` | **258** (3/nb) | **207** | **51** (24 / 27) | 0 | **63** | **23** (8 / 2 / 13) |
| `hybrid` | **258** (3/nb) | **228** | **30** (21 / 9) | 0 | **74** | **12** (7 / 1 / 4) |
| **Total** | **860** | **737** | **123** (66 / 57) | **0** | *Common: **62*** | *Union excluded: **24*** |

- **Call Log Reconciliation (`eval/phase10_llm_call_log.jsonl`):** **792** lines = **774** unique LLM run keys (1:1 with the 774 LLM keys in `phase10_checkpoint.json`) + **18** historical transient retry records (`651` `success` + `123` `deferred_oversized` + `18` `failed` retries).

---

## 3. Canonical Metric Definitions

- **Ground-Truth Binarization (`eval/phase10_benchmark_runner.py:67`, `eval/yang_eval.py:64`):** `binarize(v) = v.strip().upper().startswith("Y")`. Both `"N*"` and blank cells map to `False`. The `model` column is never scored.
- **Category Mapping:** `Category.PREPROCESSING` → `pre`, `Category.OVERLAP` → `overlap`, `Category.MULTI_TEST` → `multi`. (`target_column_in_feature_list` emits `Category.OTHER` and is excluded; `REPRODUCIBILITY` and `VALIDATION_STRATEGY` have no Yang ground truth.)
- **Majority Vote ($K=3$):** `pred[col] = (votes.count(True) > 1)`. A notebook is scored for a condition iff all required runs (`1` or `3`) have `status == "success"`.
- **Zero-Denominator Policy:** Precision = `0.0` if `TP+FP == 0`; Recall = `0.0` if `TP+FN == 0`; F1 = `0.0` if `P+R == 0`.
- **Macro-F1:** Unweighted arithmetic mean $\frac{1}{3}(F_{1,\text{pre}} + F_{1,\text{overlap}} + F_{1,\text{multi}})$.

---

## 4. Authoritative Common-Population Results ($N = 62$)

*Source:* `eval/phase10_common_evaluation.json` (`architecture_metrics_common_N62`).  
*Ground-Truth Positives in $N=62$:* `pre` = **16** (46 neg), `overlap` = **4** (58 neg), `multi` = **17** (45 neg).

| Architecture | Macro-F1 | `pre` F1 (P / R) [TP/FP/FN/TN] | `overlap` F1 (P / R) [TP/FP/FN/TN] | `multi` F1 (P / R) [TP/FP/FN/TN] |
|---|---:|---|---|---|
| `rule_only` | **0.3757** | **0.6923** (0.9000 / 0.5625) [9/1/7/45] | **0.0000** (0.0000 / 0.0000) [0/4/4/54] | **0.4348** (0.8333 / 0.2941) [5/1/12/44] |
| `llm_only` | **0.4411** | **0.7111** (0.5517 / 1.0000) [16/13/0/33] | **0.0000** (0.0000 / 0.0000) [0/6/4/52] | **0.6122** (0.4688 / 0.8824) [15/17/2/28] |
| `llm_with_context` | **0.4944** | **0.7442** (0.5926 / 1.0000) [16/11/0/35] | **0.0000** (0.0000 / 0.0000) [0/4/4/54] | **0.7391** (0.5862 / 1.0000) [17/12/0/33] |
| `hybrid` | **0.4174** | **0.5000** (0.3333 / 1.0000) [16/32/0/14] | **0.1000** (0.0625 / 0.2500) [1/15/3/43] | **0.6522** (0.5172 / 0.8824) [15/14/2/31] |

---

## 5. Authoritative Unconstrained-Population Results (Descriptive Only)

*Source:* `eval/phase10_full_benchmark_results.json` (`conditions.<cond>.metrics`). *Do not use for head-to-head comparisons.*

| Architecture | Scored $N$ | Macro-F1 (Maj) | Run Mean ± Std | `pre` F1 (P / R) [TP/FP/FN/TN] | `overlap` F1 (P / R) [TP/FP/FN/TN] | `multi` F1 (P / R) [TP/FP/FN/TN] |
|---|---:|---:|---:|---|---|---|
| `rule_only` | 86 | **0.4080** | 0.4080 ± 0.0000 | 0.6250 (0.7692 / 0.5263) [10/3/9/64] | 0.1667 (0.2000 / 0.1429) [1/4/6/75] | 0.4324 (0.8889 / 0.2857) [8/1/20/57] |
| `llm_only` | 65 | **0.4548** | 0.4548 ± 0.0000 | 0.7347 (0.5806 / 1.0000) [18/13/0/34] | 0.0000 (0.0000 / 0.0000) [0/7/5/53] | 0.6296 (0.4857 / 0.8947) [17/18/2/28] |
| `llm_with_context` | 63 | **0.4982** | 0.4933 ± 0.0083 | 0.7556 (0.6071 / 1.0000) [17/11/0/35] | 0.0000 (0.0000 / 0.0000) [0/4/4/55] | 0.7391 (0.5862 / 1.0000) [17/12/0/34] |
| `hybrid` | 74 | **0.4283** | 0.4296 ± 0.0019 | 0.5000 (0.3333 / 1.0000) [18/36/0/20] | 0.0952 (0.0625 / 0.2000) [1/15/4/54] | 0.6897 (0.5556 / 0.9091) [20/16/2/36] |

---

## 6. Authoritative Statistical Findings ($N = 62$)

*Sources:* `eval/phase10_common_evaluation.json` (`pairwise_bootstrap_macro_f1`, `pairwise_mcnemar_tests`) and `eval/statistical_results.json` (`comparisons`).

### 6.1 Paired Bootstrap $\Delta\text{Macro-F1}$ ($B = 5{,}000$)
- `llm_with_context − llm_only`: **$\Delta = +0.0533$**, 95% CI **$[+0.0125, +0.1027]$**, $p = 0.0218$ *(significant at $\alpha = 0.05$)*
- `llm_with_context − rule_only`: $\Delta = +0.1187$, 95% CI $[-0.0043, +0.2523]$, $p = 0.0722$ *(n.s.)*
- `llm_with_context − hybrid`: $\Delta = +0.0770$, 95% CI $[-0.0135, +0.1541]$, $p = 0.0726$ *(n.s.)*
- `llm_only − rule_only`: $\Delta = +0.0654$, 95% CI $[-0.0585, +0.2024]$, $p = 0.3232$ *(n.s.)*
- `hybrid − rule_only`: $\Delta = +0.0417$, 95% CI $[-0.1063, +0.1975]$, $p = 0.5902$ *(n.s.)*
- `hybrid − llm_only`: $\Delta = -0.0237$, 95% CI $[-0.0967, +0.0547]$, $p = 0.5708$ *(n.s.)*

### 6.2 McNemar Exact Tests Surviving Multiplicity Correction ($\alpha = 0.05$)
- **Survives Holm-Bonferroni (`15` planned / `18` total):**
  - `rule_only` vs `hybrid` on `pre`: $n_{01}=7, n_{10}=31$, $\chi^2_{\text{cc}}=13.9211$, $p_{\text{raw}}=0.0001$, $p_{\text{Holm,15}}=0.0016$, $p_{\text{BH,15}}=0.0009$ (`rule_only` higher accuracy).
  - `llm_with_context` vs `hybrid` on `pre`: $n_{01}=0, n_{10}=21$, $\chi^2_{\text{cc}}=19.0476$, $p_{\text{raw}} < 0.0001$ ($9.54 \times 10^{-7}$), $p_{\text{Holm,15}}=0.0000$, $p_{\text{BH,15}}=0.0000$ (`llm_with_context` higher accuracy).
  - `llm_only` vs `hybrid` on `pre` *(18-test family)*: $n_{01}=0, n_{10}=19$, $\chi^2_{\text{cc}}=17.0526$, $p_{\text{raw}} < 0.0001$ ($3.81 \times 10^{-6}$), $p_{\text{Holm,18}}=0.0001$, $p_{\text{BH,18}}=0.0000$ (`llm_only` higher accuracy).
- **Survives BH-FDR only (not Holm):** `rule_only` vs `hybrid` and `llm_with_context` vs `hybrid` on `overlap` ($n_{01}=1, n_{10}=11$, $p_{\text{raw}}=0.0063$, $p_{\text{Holm,15}}=0.0825$, $p_{\text{BH,15}}=0.0238$).
- **Raw $p < 0.05$ ONLY (does NOT survive Holm or BH):** `llm_only` vs `llm_with_context` on `multi` ($n_{01}=8, n_{10}=1$, $\chi^2_{\text{cc}}=4.0000$, $p_{\text{raw}}=0.0391$, $p_{\text{Holm,15}}=0.4297$, $p_{\text{BH,15}}=0.1172$).
