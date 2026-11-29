# Phase 10 — Research Results, Analysis & Discussion Report (Phase 4)

**Document Type:** Empirical Findings, Critical Analysis & Research Discussion  
**Project:** PipelineGuardian  
**Author:** Teammate 1 (Yang Corpus + LLM Architecture Evaluation)  
**Lead Researcher:** Arushi Sagar  
**Evaluation Baseline:** Common Scored Population ($N = 62$) across `rule_only`, `llm_only`, `llm_with_context`, and `hybrid`

---

## 1. Executive Findings Summary

Our controlled empirical comparison of static AST rules, standalone LLM reasoning, context-augmented LLM reasoning, and selective hybrid routing across the real-world Yang ML notebook corpus yields five primary findings:

1. **Context Augmentation is the Superior LLM Strategy:** Providing structured notebook context (`llm_with_context`) produces the highest overall Macro-F1 (**0.4944**), achieving a statistically significant improvement over standalone LLM auditing on multi-test leakage under an unadjusted test ($p = 0.0391$, McNemar test; this result does not survive Bonferroni correction for multiple comparisons across 18 pairwise category-level tests); $\Delta = +0.0533$ Macro-F1, $95\%$ bootstrap CI $[+0.0125, +0.1027]$, $p = 0.0218$ (unadjusted).
2. **The Precision–Recall Dichotomy:** Deterministic AST analysis (`rule_only`) acts as a high-precision, conservative filter (Precision: $0.9000$ on `pre`, $0.8333$ on `multi`), while LLM architectures prioritize recall at the expense of precision (Recall: $1.0000$ on `pre`, $0.8824$–$1.0000$ on `multi`).
3. **Hybrid Architecture Suffers from False Positive Cascades:** Despite routing LLM escalation only to `overlap` and `multi`, the `hybrid` architecture achieved a lower Macro-F1 (**0.4174**) than `llm_only` and `llm_with_context`. This was driven by severe over-flagging on preprocessing ($32$ FP vs. $1$ FP for `rule_only`), demonstrating that naive union-based routing harms overall precision.
4. **Data Overlap Leakage is Uniformly Intractable:** All four architectures struggled to detect data overlap leakage effectively (F1 scores between $0.0000$ and $0.1000$). Overlap detection requires entity-level data awareness and runtime value distribution tracking that neither static AST flow nor isolated LLM reasoning can reliably infer from source code alone.
5. **Prompt Length Governs Practical Feasibility:** In real-world multi-step notebooks, $27.9\%$ of notebooks ($24 / 86$) exceeded provider token limits and had to be deferred.

---

## 2. In-Depth Architectural Performance

### 2.1 Deterministic Analysis (`rule_only`: Macro-F1 = 0.3757)
- **Preprocessing Leakage (`pre`):** Precision = $0.9000$, Recall = $0.5625$, F1 = **$0.6923$** ($9$ TP, $1$ FP, $7$ FN, $45$ TN).
  - *Mechanism:* Static AST rules excel when scalers or imputers (`StandardScaler`, `SimpleImputer`, `MinMaxScaler`) have explicit `.fit()` or `.fit_transform()` calls occurring prior to `train_test_split()`.
  - *Failure Modes:* Misses custom transformation functions, manual loop-based aggregations, and implicit feature scaling buried in custom helper utilities ($7$ FN).
- **Multi-Test Leakage (`multi`):** Precision = $0.8333$, Recall = $0.2941$, F1 = **$0.4348$** ($5$ TP, $1$ FP, $12$ FN, $44$ TN).
  - *Mechanism:* Tracks repeated `.predict()` or `.score()` calls on test sets across distinct model variables.
  - *Failure Modes:* High precision ($0.8333$), but severely hindered recall ($0.2941$) when models are evaluated inside loops, cross-validation wrappers, or modular function calls that obscure variable lineage.
- **Data Overlap (`overlap`):** Precision = $0.0000$, Recall = $0.0000$, F1 = **$0.0000$** ($0$ TP, $4$ FP, $4$ FN, $54$ TN).
  - Static AST flow cannot observe whether train and test partitions share entity IDs or identical row hashes without runtime dataframe profiling.

---

### 2.2 Standalone LLM Auditing (`llm_only`: Macro-F1 = 0.4411)
- **Performance:** Preprocessing F1 = **$0.7111$** (P=$0.5517$, R=$1.0000$); Multi-Test F1 = **$0.6122$** (P=$0.4688$, R=$0.8824$); Overlap F1 = **$0.0000$**.
- **Recall Advantage:** The raw LLM exhibits complete recall on preprocessing ($16 / 16$ detected) and near-complete recall on multi-test ($15 / 17$ detected).
- **Hallucination & False Positives:** Without grounded context, the LLM hallucinates violations where transformations were properly scoped to training subsets, incurring $13$ FP on `pre` and $17$ FP on `multi`.

---

### 2.3 Context-Augmented LLM Auditing (`llm_with_context`: Macro-F1 = 0.4944)
- **Performance:** Preprocessing F1 = **$0.7442$** (P=$0.5926$, R=$1.0000$); Multi-Test F1 = **$0.7391$** (P=$0.5862$, R=$1.0000$); Overlap F1 = **$0.0000$**.
- **The Empirical Impact of NotebookContext:**
  - Providing exact split line numbers, fit/transform call sites, and schema signals improved multi-test precision from $0.4688$ to **$0.5862$** while pushing recall to **$1.0000$** ($17 / 17$).
  - The paired McNemar test demonstrates that this improvement is statistically significant on multi-test leakage ($p = 0.0391$, $\chi^2 = 4.0000$).
  - *Explanation:* Context grounds the LLM’s attention. Instead of scanning hundreds of lines of boilerplate imports and plotting code, the model is directed to the exact boundary between data preparation and evaluation, eliminating false negatives without inflating false alarms.

---

### 2.4 Hybrid Architecture (`hybrid`: Macro-F1 = 0.4174)
- **Performance:** Preprocessing F1 = **$0.5000$** (P=$0.3333$, R=$1.0000$); Multi-Test F1 = **$0.6522$** (P=$0.5172$, R=$0.8824$); Overlap F1 = **$0.1000$** (P=$0.0625$, R=$0.2500$).
- **The False Positive Penalty:**
  - In `hybrid`, `rule_only` detections are combined with selective LLM escalation.
  - While this captures $1$ true positive in overlap (raising overlap F1 from $0.0000$ to $0.1000$), it generates $15$ false positives on overlap and an alarming $32$ false positives on preprocessing.
  - As a result, `hybrid` underperforms both `llm_only` ($0.4411$) and `llm_with_context` ($0.4944$).
  - *Lesson:* Selective escalation must incorporate confidence gating or consensus voting rather than naive union routing; otherwise, the noise introduced by escalating hard categories cancels out deterministic gains.

---

## 3. Why Data Overlap Leakage is Hard Across All Architectures

In the common population ($N = 62$), data overlap leakage exhibits an extremely low positive prevalence ($4$ positive cases, $58$ negative cases).
- `rule_only`, `llm_only`, and `llm_with_context` all achieved **$\text{F1} = 0.0000$** ($0$ TP).
- `hybrid` detected $1$ case, but at the cost of $15$ false positives ($\text{Precision} = 0.0625$, $\text{F1} = 0.1000$).

### Root Cause Analysis:
1. **Semantic Ambiguity:** Data overlap in machine learning often arises from entity grouping (e.g., patient IDs or hospital branches appearing in both train and test folds). Source code inspection alone rarely reveals whether `df['id']` represents an independent observation or a grouping identifier.
2. **Missing Runtime Artifacts:** Detecting whether a random split resulted in identical records requires inspecting the underlying dataset values, not just the `.split()` call.
3. **Recommendation:** Data overlap detection cannot be solved purely by code auditing (whether static or LLM-based); it necessitates integrating runtime data profiling (e.g., checking entity intersection across train/test indices).

---

## 4. Methodological Implications: The Common $N=62$ Requirement

### Survivorship & Denominator Effects
If evaluated on their raw scored populations:
- `rule_only` scored $86$ notebooks (Macro-F1 = $0.4080$).
- `llm_only` scored $65$ notebooks (Macro-F1 = $0.4548$).
- `llm_with_context` scored $63$ notebooks (Macro-F1 = $0.4982$).
- `hybrid` scored $74$ notebooks (Macro-F1 = $0.4283$).

Comparing raw figures across different subsets is scientifically misleading because longer, more complex notebooks (which were deferred as oversized in LLM conditions) are systematically retained in `rule_only` but omitted in LLM conditions.
When restricted to the identical $N = 62$ common population:
- `rule_only` Macro-F1 drops to **$0.3757$** (revealing that on simpler notebooks, rules suffer from lower recall).
- `llm_with_context` retains its leadership at **$0.4944$**.
- This validates the Project Lead's decision that all formal architecture comparisons must use the common $N=62$ population.

> **Important caveat:** $N = 62$ is **not a random sample** of the 86-notebook manifest. Exclusions are deterministic and monotonically correlated with notebook source-code length (all 24 excluded notebooks exceeded the 7,000-token preflight limit). The findings apply to small-to-medium-sized ML notebooks ($\leq$21,000 source characters) and may not extend to larger pipeline notebooks.

---

## 5. Limitations & Threats to Validity

1. **Context Window & Deferrals:** The $24$ excluded notebooks represent the longest $27.9\%$ of the manifest. Our findings generalize to standard-length ML workflows; very long notebooks (>28,000 characters or >7,000 input tokens) require chunking, hierarchical AST summarization, or higher-tier API quotas.
2. **Greedy Decoding (Temperature = 0):** While greedy decoding ensures reproducibility and zero sampling variance, repeated runs under temperature 0 yield near-deterministic outputs. The majority voting protocol nonetheless protected against rare provider-level token formatting anomalies.
3. **Absence of Token Telemetry:** Because the LangChain structured output chain did not capture usage headers, exact API costs cannot be empirically claimed and are reported based on architecture call counts ($1$ call/nb for `rule_only` vs. $3$ calls/nb for LLM conditions).

---
*Results validated against machine-readable evaluation artifact `eval/phase10_common_evaluation.json`.*
