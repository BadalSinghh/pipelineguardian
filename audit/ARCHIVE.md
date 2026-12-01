# PipelineGuardian — Consolidated Audit & Discrepancy Archive

**Baseline:** `main` (`origin/main` at `d150607`, consolidated 2026-12-01)  
**Primary Documents:** [README.md](../README.md) · [PROJECT_REVIEW.md](../PROJECT_REVIEW.md)

This archive preserves the verifiable audit evidence from Phase 10 discrepancy resolution, teammate PR reconciliation, and repository cleanup. All raw JSONs, checkpoints, call logs, and ground-truth CSVs remain untouched in `eval/`.

---

## 1. Phase 10 Discrepancy Resolution Summary

| # | Discrepancy in Superseded Reports | Status | Authoritative Source & Resolution |
|---|---|---|---|
| **1** | `phase10_common_evaluation_report.md` §5 listed 11 notebook IDs (`2021-09-12/nb_3025.py`, `nb_3053.py`, `2021-09-15/nb_1583.py`, `nb_3583.py`, `nb_660.py`, `2021-09-16/nb_1449.py`, `nb_1551.py`, `nb_1834.py`, `nb_210.py`, `nb_2109.py`, `2021-09-30/nb_71.py`) absent from `phase10_common_evaluation.json` and `phase10_checkpoint.json` | **RESOLVED** | `eval/phase10_common_evaluation.json` (`population.common_notebook_ids`, $N=62$) is authoritative and matches the exact 4-condition `all-success` intersection in `eval/phase10_checkpoint.json`. |
| **2** | `phase10_validation_report.md` §4.1 swapped/misreported LLM run counts (`228/30`, `222/36`, `201/57`), listed 7 non-existent test files, and cited `eval/ground-truth.csv` with `0/1` labels | **RESOLVED** | `eval/phase10_checkpoint.json` (860 runs = 737 `success` + 123 `deferred_oversized` + 0 `failed`): `rule_only` **86/0/0**, `llm_only` **216/42/0**, `llm_with_context` **207/51/0**, `hybrid` **228/30/0**. GT is `eval/yang_corpus/ground_truth/ground-truth.csv` (`nb,model,pre,overlap,multi,`). |
| **3** | `phase10_publication_tables.md` Table 5 conflicted with `phase10_full_benchmark_results.json`, and Markdown vs. LaTeX disagreed on `Rule-Only` (`0.4080` vs. `0.3340`) | **RESOLVED** | Recomputed from `phase10_checkpoint.json`: `rule_only` ($N=86$) **0.4080**, `llm_only` ($N=65$) **0.4548**, `llm_with_context` ($N=63$) **0.4982**, `hybrid` ($N=74$) **0.4283**. |
| **4** | `phase10_paper_integration.md` named `Qwen 2.5 Coder 32B`, claimed an `8,192-token` context ceiling, and misdescribed `rule_only` (dataflow graph), `llm_with_context` (AST warnings), and `hybrid` (rule-triggered) | **PARTIALLY RESOLVED** | Verified model: **`qwen/qwen3.8-27b`** (`groq`, `temp=0`, `max_tokens=1500`). Limits: `28,000`-char manifest cap, `7,000` ITPM preflight proxy (HTTP 413), `1,000` OTPM rate limit (HTTP 429). **UNRESOLVED:** actual API token usage/cost was not logged. |
| **5** | Pre-cleanup `README.md` had unclosed code fence, `20 fixtures`, `TP=9`, `Llama 3.3 70B`, and conflated production (`agent.py`) vs. research (`conditions.py`) tools | **RESOLVED** | Rewritten in [README.md](../README.md) against `eval/expected.json` (40 fixtures, `TP=21`), `pipelineguardian/llm_config.py`, and `pipelineguardian/agent.py`. |

---

## 2. Authoritative Phase 10 Source-of-Truth Reference

- **Common Set ($N = 62$, `eval/phase10_common_evaluation.json`):** `llm_with_context` **0.4944** > `llm_only` **0.4411** > `hybrid` **0.4174** > `rule_only` **0.3757**.
- **Bootstrap $\Delta\text{Macro-}F_1$ ($B = 5{,}000$):** `llm_with_context - llm_only` = **$+0.0533$** $[+0.0125, +0.1027]$, $p = 0.0218$.
- **McNemar (`eval/statistical_results.json`):** `llm_only` vs. `llm_with_context` on `multi` has $p_{\text{raw}} = 0.0391$ ($p_{\text{Holm,15}} = 0.4297$, $p_{\text{BH,15}} = 0.1172$). Surviving Holm ($\alpha = 0.05$): `rule_only` vs. `hybrid` on `pre` ($p_{\text{Holm,15}} = 0.0016$), `llm_with_context` vs. `hybrid` on `pre` ($p_{\text{Holm,15}} = 0.0000$), and `llm_only` vs. `hybrid` on `pre` ($p_{\text{Holm,18}} = 0.0001$).
- **Hybrid `pre` FP Root Cause:** Proven code defect—`llm_context_auditor.run()` and `hybrid_router.run_hybrid()` did not filter `result.findings` to `categories_only=[OVERLAP, MULTI_TEST]` while `_build_prompt()` still included `fit_transform_call_sites` and `"preprocessing"` in the footer/schema. The behavioural trigger for `qwen/qwen3.8-27b` emitting `pre=True` on 48/62 notebooks remains a **suspected mechanism** (raw `LLMFinding` text not saved).

---

## 3. Merged PR & Teammate Contribution Provenance (`origin/main` `d150607`)

- **PR #1 & #2 (`arushiiii18`):** Core detectors, `agent.py`, `api.py`, `cli.py`, `frontend/index.html`, 4-architecture harness (`conditions.py`), 40 synthetic fixtures, Yang GT CSVs.
- **PR #3 (`arushiiii18`, `f3c18be`):** Isolated `eval/learned_detector/` v1/v2 (RF F1 = `0.0000` on Yang $N=57$ due to TF-IDF shortcuts; v3 remains unmerged on `exp/learned-detector` `5c3f54a`).
- **PR #4 (`ArchyMittal` / Teammate 1, `9009f30`):** `phase10_benchmark_runner.py`, `nb_334` repair, 86-notebook manifest, 860-record checkpoint, 792-line call log, $N=62$ common evaluation.
- **PR #5 (`arnav-gupta-303` / Teammate 2, `e7eb5a7`):** `eval/run_statistical_evaluation.py` (Holm/BH corrections), `eval/run_reproducibility_benchmark.py` (20 cases / 23 observations).
- **PR #6 (`AkshatAnand007` / Teammate 3, `f93d520`):** Rubric v1.1 updates (`eval/rubrics/`), `ground_truth_audit_report.md`, `ingest_real_world.py` v3, `compute_agreement.py` flags, `agreement_results.json` (`NOT RUN`), `validation_benchmark/results_latest.json` (`10/11`), `MODEL_CHANGE_LOG`.

---

## 4. Remaining Open Issues & Pending QA

1. **Unlogged API token usage/cost** in `eval/phase10_llm_call_log.jsonl`.
2. **Unfrozen `eval/experiment_config.yaml`** (`0` notebooks in `eval/real_world_reproducibility/ground_truth.json`; Cohen's kappa `NOT RUN`).
3. **Missing `scipy` & `httpx` in `requirements.txt`** (`pytest tests/` fails collection on `tests/test_statistics_reproducibility.py` without `scipy`).
4. **Pending Teammate 4 QA:** `api.py` malformed-input/LLM error handling and `frontend/index.html` (`12_group_leak_random_split.py` CSV dependency, `.badge.confidence` CSS, `category`/`source` badges, HTML escaping).
