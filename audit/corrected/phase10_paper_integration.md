# Phase 10 Paper Integration Package (Reconciled Copy)

> **Audit Reconciliation Notice:** Reconciled against `origin/main` (`d150607`) on 2026-12-01. Fixed model identifier (`qwen/qwen3.8-27b`), Yang citation year (`2022`), `nb_334` JSON repair description, `rule_only` (AST/line-order, no dataflow graph), `llm_with_context` (facts only, no AST rule warnings), `hybrid` (unconditional escalation + proven `categories_only` filtering bug vs. suspected prompt mechanism), Groq `7,000 ITPM` / `1,000 OTPM` limits + unlogged token telemetry, and ground-truth path (`eval/yang_corpus/ground_truth/ground-truth.csv`).

---

## 1. Abstract Integration Text

> **Abstract:** Data leakage in machine learning (ML) computational notebooks undermines model generalization and yields misleadingly optimistic offline metrics. While deterministic static analysis offers high precision and millisecond execution, rigid pattern matching suffers from low recall on idiosyncratic coding patterns. Conversely, Large Language Models (LLMs) offer semantic flexibility at the cost of higher false-positive rates and provider rate-limit latency. In this work, we conduct an empirical four-architecture comparison on the Yang et al. (2022) data-leakage corpus across three leakage modalities (preprocessing, data overlap, and multi-test): (1) **Rule-Only** deterministic AST/regex analysis, (2) **LLM-Only** zero-shot auditing (`qwen/qwen3.8-27b` via Groq), (3) **LLM-with-Context** (injecting fact-only structural AST summaries without rule conclusions), and (4) **Hybrid Routing** (trusting deterministic preprocessing/reproducibility rules while unconditionally escalating overlap and multi-test checks to the contextual LLM). On the strictly aligned common population ($N = 62$, $K = 3$ majority voting), **LLM-with-Context** achieves the highest overall performance ($\text{Macro-}F_1 = 0.4944$), outperforming **LLM-Only** ($0.4411$; paired bootstrap $\Delta \text{Macro-}F_1 = +0.0533$, 95% CI $[+0.0125, +0.1027]$, $p = 0.0218$). While **Rule-Only** achieves superior precision ($0.9000$ preprocessing, $0.8333$ multi-test), LLMs achieve up to $1.0000$ recall with higher false-alarm rates, and an un-filtered `categories_only` prompt path degraded `hybrid` preprocessing precision to $0.3333$. All static and LLM modalities struggle on data overlap leakage ($F_1 \le 0.1000$) without runtime dataset access.

---

## 2. Methodology: Dataset Curation & Preprocessing

### 2.1 Benchmark Corpus (Yang et al. 2022)
We evaluate against the empirical ML notebook benchmark from Yang et al. (ESEC/FSE 2022), comprising 100 notebooks (`eval/yang_corpus/ground_truth/ground-truth.csv`) labeled across `pre` (preprocessing), `overlap` (data overlap), and `multi` (multi-test). Under the frozen binarization rule (`binarize(v) = v.strip().upper().startswith("Y")`), `N*` entries and 34 blank entries map to `False`. The `model` applicability column is excluded from scoring.

### 2.2 Notebook Extraction and Non-Destructive JSON Repair
Notebooks are flattened in `execution_count` order via `notebook_parser.py` (`nbformat`). Pre-benchmark curation excluded 14 notebooks (13 AST syntax errors + 1 oversized file `2021-09-02/nb_1449.py` at 51,329 chars > `CHAR_LIMIT_PROXY = 28,000`), yielding an 86-notebook manifest (`eval/phase9_manifest.json`). Notebook `2021-09-09/nb_334.ipynb` contained malformed JSON cell headers (`NotJSONError`) in the upstream archive; a repaired copy is stored non-destructively at `eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb` while leaving the original file untouched.

---

## 3. Evaluated Architectures

1. **`rule_only` (`conditions.py`):** Runs `leakage_detector.py`, `reproducibility_checker.py`, `overlap_detector.py`, and `multitest_detector.py` using Python `ast` traversal, source line-number ordering, and string/regex checks (no dataflow graph).
2. **`llm_only` (`llm_only_auditor.py`):** Passes raw flattened source code (and dataset schema if supplied; `df=None` in Yang) to `qwen/qwen3.8-27b` (`provider="groq"`, `temperature=0`, `max_tokens=1500`).
3. **`llm_with_context` (`context_builder.py` + `llm_context_auditor.py`):** Prepends a structured `NotebookContext` block containing **structural facts only** (`split_call_lines`, `fit_transform_call_sites`, schema signals when `df` is provided). An enforced import ban ensures `context_builder.py` never imports rule detectors or leaks rule warnings/conclusions.
4. **`hybrid` (`hybrid_router.py`):** Trusts deterministic `PREPROCESSING` and `REPRODUCIBILITY` rules without LLM dispatch for those checks, **unconditionally** keeps and escalates `OVERLAP` and `MULTI_TEST` to `llm_context_auditor.run(..., categories_only=[Category.OVERLAP, Category.MULTI_TEST])` on every notebook, and gates `VALIDATION_STRATEGY` on `SchemaSignals.has_trigger` (inactive when `df=None`).

---

## 4. Empirical Findings ($N = 62$) & Statistical Caveats

- **Common-Population Macro-$F_1$:** `llm_with_context` (**0.4944**) > `llm_only` (**0.4411**) > `hybrid` (**0.4174**) > `rule_only` (**0.3757**).
- **Context Augmentation Benefit:** `llm_with_context` improves Macro-$F_1$ over `llm_only` by $+0.0533$ (95% CI $[+0.0125, +0.1027]$, $p = 0.0218$). On `multi`, `llm_with_context` reaches $100\%$ recall ($17/17$, $F_1 = 0.7391$ vs. $0.6122$; McNemar $p_{\text{raw}} = 0.0391$), though that single-category McNemar result does **not** survive multiple-comparison correction ($p_{\text{Holm,15}} = 0.4297$, $p_{\text{BH,15}} = 0.1172$).
- **Hybrid Preprocessing False Positives (Architectural Bug Disclosure):** `hybrid` produced **32 `pre` FPs** (Precision $0.3333$) vs. **1 FP** in `rule_only` and **11 FPs** in `llm_with_context`. Code and checkpoint inspection proves this was caused by missing `categories_only` output filtering in `llm_context_auditor.run()` and `hybrid_router.run_hybrid()` combined with `_build_prompt()` still passing `fit_transform_call_sites` and listing `"preprocessing"` in the prompt footer and Pydantic schema; omitting the `Preprocessing leakage` definition from the top list is the suspected mechanism behind `qwen/qwen3.8-27b` predicting `pre=True` on 48/62 notebooks.
- **Data Overlap Bottleneck:** All architectures achieved $F_1 \le 0.1000$ on `overlap` (4 positives in $N=62$), confirming code-only static/LLM inspection cannot resolve dataset-level overlap.

---

## 5. Threats to Validity & Limitations

1. **Provider Rate-Limit Deferrals (Length Bias):** Groq on-demand caps (**7,000 ITPM** preflight estimate at `chars / 3.0`, HTTP 413; and **1,000 OTPM**, HTTP 429) caused 24 of 86 manifest notebooks to be deferred in $\ge 1$ LLM architecture (`123` of `860` runs deferred; `0` failed). Results on $N = 62$ apply strictly to notebooks within these limits.
2. **Unlogged Token Telemetry:** `eval/phase10_llm_call_log.jsonl` logs timestamps, latency, model, and status across 792 lines (774 unique LLM keys + 18 retries), **not** actual API prompt/completion token counts; token-cost comparisons are therefore not reported.
3. **Single Model & Static Scope:** Results reflect `qwen/qwen3.8-27b` (`temperature=0`, `max_tokens=1500`) without attached CSV datasets (`df=None`) or runtime execution.
4. **Unfrozen Real-World Reproducibility Corpus:** `eval/real_world_reproducibility/` currently contains `0` notebooks and inter-rater agreement has not been executed (`agreement_results.json`: `NOT RUN`); `eval/experiment_config.yaml` remains `UNFROZEN`.

---

## 6. Reproducibility & Archival Artifacts

- Manifest: `eval/phase9_manifest.json` (86 notebooks)
- Ground Truth: `eval/yang_corpus/ground_truth/ground-truth.csv` (100 rows)
- Checkpoint: `eval/phase10_checkpoint.json` (860 records: 737 `success`, 123 `deferred_oversized`, 0 `failed`)
- Call Log: `eval/phase10_llm_call_log.jsonl` (792 lines: 774 unique keys + 18 retries)
- Common Evaluation & Statistics: `eval/phase10_common_evaluation.json` ($N=62$), `eval/statistical_results.json`
- Offline Test Suite (`origin/main` `d150607`): `pytest tests/ -q` (**237 passed**)
