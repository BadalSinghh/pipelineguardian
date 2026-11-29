# Phase 10 — Experimental Methodology & Reproducibility Guide (Phase 3)

**Document Type:** Formal Research Methodology & Experimental Protocol Specification  
**Project:** PipelineGuardian  
**Author:** Teammate 1 (Yang Corpus + LLM Architecture Evaluation)  
**Lead Researcher:** Arushi Sagar  

---

## 1. Dataset & Corpus Curation

### 1.1 Upstream Corpus Origin
The empirical benchmark is conducted on the real-world machine learning notebook corpus published by Yang et al. (*"Data Leakage in Notebooks"*, ESEC/FSE 2022). The Yang corpus consists of open-source Jupyter notebooks scraped from GitHub, containing authentic multi-step data science workflows including data cleaning, feature engineering, train/test splitting, model training, and evaluation.

### 1.2 Ground-Truth Labeling & Category Taxonomy
The ground truth is specified in [`eval/yang_corpus/ground_truth/ground-truth.csv`](file:///C:/Users/archy/OneDrive/Desktop/SEM%204/NLP/PIPELINEGAURDIAN/eval/yang_corpus/ground_truth/ground-truth.csv) across three core data leakage categories:
1. **Preprocessing Leakage (`pre`):** Transformations, scalers, imputers, or encoders fit on the entire dataset prior to splitting into train and test sets, or test data leaked into training feature distributions.
2. **Data Overlap Leakage (`overlap`):** Identical samples, duplicate records, or group-entity data appearing in both training and test sets due to improper splitting or absence of split boundaries.
3. **Multi-Test Leakage (`multi`):** Iterative parameter tuning, model selection, or feature selection performed directly against a final held-out test set rather than a separate cross-validation or validation partition.

#### Ground-Truth Label Binarization Rule
Ground truth entries contain categorical annotations (e.g., `"Y"`, `"Y (mean)"`, `"Y (MinMaxScaler)"`, `"N"`, or blank). The binarization rule is strictly standardized across the evaluator:
```python
def binarize(v: str) -> bool:
    return str(v).strip().upper().startswith("Y")
```
Cells starting with `"Y"` are mapped to `True`; blanks, `"N"`, or other prefixes are mapped to `False`.

### 1.3 Corpus Eligibility & Manifest Curation
The upstream corpus contains 100 candidate notebooks. Prior to benchmark execution, a standardized, automated pre-benchmark curation pass is applied:
- **13 AST Syntax/Parse Exclusions:** Notebooks with invalid Python syntax that cannot be parsed into an Abstract Syntax Tree (AST) by Python 3.11 (e.g., missing commas, unclosed parenthesis, invalid indentation in non-executed script cells).
- **1 Structural File Size Exclusion:** `GitHub-data/notebooks/2021-09-02/nb_1449.py` (51,329 characters > 28,000 character raw limit).
- **Frozen Eligible Manifest Population:** **86 common-set notebooks** (`eval/phase9_manifest.json`).

### 1.4 Repaired Notebook Protocol (`nb_334.py`)
- Notebook `GitHub-data/notebooks/2021-09-09/nb_334.py` contained an upstream encoding defect (malformed JSON dictionary headers) preventing initial AST cell parsing.
- A verified repaired copy was generated and preserved in [`eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb`](file:///C:/Users/archy/OneDrive/Desktop/SEM%204/NLP/PIPELINEGAURDIAN/eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb).
- **Change Control Rule:** The original malformed notebook in `eval/yang_corpus/notebooks/2021-09-09-nb_334.ipynb` remains completely unaltered. The benchmark runner's resolver (`resolve_notebook_path`) explicitly routes `nb_334.py` to the approved repaired artifact.

---

## 2. Auditing Architectures

PipelineGuardian evaluates four distinct auditing paradigms on the identical notebook population:

```
                  ┌──────────────────────────────────────────────┐
                  │              Input ML Notebook               │
                  └──────────────────────┬───────────────────────┘
                                         │
                 ┌───────────────────────┴───────────────────────┐
                 │                                               │
                 ▼                                               ▼
     ┌───────────────────────┐                       ┌───────────────────────┐
     │  Static AST Extractor │                       │ Schema Signal Builder │
     └───────────┬───────────┘                       └───────────┬───────────┘
                 │                                               │
     ┌───────────┴──────────────────────────────┐                │
     ▼                                          ▼                ▼
[rule_only]                                [llm_only]   [llm_with_context]
Deterministic AST rules                     Raw code       Code + Context
(Preprocessing, Overlap, Multi-test)        Prompt         (Splits, Schema)
     │                                          ▲                ▲
     └──────────────────┬───────────────────────┴────────────────┘
                        │
                        ▼
                    [hybrid]
             Deterministic Base +
        Selective Escalation on Overlap & Multi-test
```

### 2.1 `rule_only` (Deterministic Baseline)
- **Implementation:** [`pipelineguardian/tools/leakage_detector.py`](file:///C:/Users/archy/OneDrive/Desktop/SEM%204/NLP/PIPELINEGAURDIAN/pipelineguardian/tools/leakage_detector.py), [`overlap_detector.py`](file:///C:/Users/archy/OneDrive/Desktop/SEM%204/NLP/PIPELINEGAURDIAN/pipelineguardian/tools/overlap_detector.py), [`multitest_detector.py`](file:///C:/Users/archy/OneDrive/Desktop/SEM%204/NLP/PIPELINEGAURDIAN/pipelineguardian/tools/multitest_detector.py).
- **Mechanism:** Traverses notebook AST nodes to track variable flow, fit/transform calls, split locations, and repeated evaluations. Emits findings with $100\%$ determinism, zero API latency, and zero token cost.

### 2.2 `llm_only` (Direct LLM Code Review)
- **Implementation:** [`pipelineguardian/tools/llm_only_auditor.py`](file:///C:/Users/archy/OneDrive/Desktop/SEM%204/NLP/PIPELINEGAURDIAN/pipelineguardian/tools/llm_only_auditor.py).
- **Mechanism:** Concatenates all code cells into a prompt with category definitions and rubrics, prompting the LLM to inspect the raw code directly and return structured Pydantic findings via function calling.

### 2.3 `llm_with_context` (Context-Augmented LLM Auditing)
- **Implementation:** [`pipelineguardian/tools/llm_context_auditor.py`](file:///C:/Users/archy/OneDrive/Desktop/SEM%204/NLP/PIPELINEGAURDIAN/pipelineguardian/tools/llm_context_auditor.py) & [`context_builder.py`](file:///C:/Users/archy/OneDrive/Desktop/SEM%204/NLP/PIPELINEGAURDIAN/pipelineguardian/tools/context_builder.py).
- **Mechanism:** Augments the raw code prompt with a pre-extracted `NotebookContext` object containing:
  - Exact split call sites and line numbers.
  - Fit/transform call sites and target variables.
  - Dataset schema signals (presence of temporal/timestamp columns, group identifiers, target class distribution).
  - Isolates what explicit structural signals provide over unguided code reading.

### 2.4 `hybrid` (Deterministic Base with Selective Escalation)
- **Implementation:** [`pipelineguardian/tools/hybrid_router.py`](file:///C:/Users/archy/OneDrive/Desktop/SEM%204/NLP/PIPELINEGAURDIAN/pipelineguardian/tools/hybrid_router.py).
- **Mechanism:** Uses `rule_only` as the base audit. Where static analysis is known to struggle (complex overlap scenarios and multi-test tracking), the hybrid router invokes the context-augmented LLM auditor restricted specifically to `[Category.OVERLAP, Category.MULTI_TEST]` and merges the findings.

---

## 3. LLM Configuration & Execution Protocol

### 3.1 Model & Provider Settings
All LLM inferences are frozen to an identical configuration:
- **Provider:** Groq Cloud API
- **Model:** `qwen/qwen3.8-27b`
- **Temperature:** `0.0` (greedy decoding for maximal determinism)
- **Max Output Tokens:** `1500`
- **Prompt Version:** `v1`
- **Context Schema Version:** `v1`
- **Invocation Mode:** LangChain `ChatGroq.with_structured_output(LLMAuditResult)`

### 3.2 Repetition & Majority Voting
- **Runs per Notebook:** Exactly **3 independent runs** per notebook for all LLM conditions (`llm_only`, `llm_with_context`, `hybrid`).
- **Majority Voting Rule:** For each category $c \in \{\text{pre}, \text{overlap}, \text{multi}\}$, the binary prediction is determined by:
  $$\hat{y}_c = \mathbb{I}\left( \sum_{r=1}^3 y_{c}^{(r)} \ge 2 \right)$$
  A defect is flagged if and only if at least 2 of the 3 runs detect the issue.

### 3.3 Rate-Limit Handling & Request Pacing
- **Request Pacing:** Frozen delay of `PACING_DELAY_SEC = 25` seconds between consecutive API calls.
- **OTPM Rate-Limit Recovery:** On HTTP 429 quota exhaustion (e.g., Groq's 1,000 output tokens per minute limit), the runner raises `QuotaLimitError`, saves the current attempt, flushes the checkpoint and call log synchronously to disk, and halts cleanly without auto-restarting.
- **Preflight Deferral Mechanism (`check_preflight_request`):**
  - Evaluates estimated prompt tokens against Groq's on-demand 7,000 ITPM limit using a conservative density estimate of $3.0$ characters per token.
  - Prompts exceeding 7,000 tokens are proactively marked `deferred_oversized` (`attempts: 0`, `latency_s: 0.0`) without wasting API quota.

---

## 4. Evaluation Protocol & Metrics

### 4.1 Strict Scoring Rule
To prevent survivorship bias and corrupted variance metrics:
1. Every notebook requires all 3 LLM runs to succeed to receive a majority-vote score.
2. Incomplete, failed, or deferred notebooks are **never** imputed as negative (`False`) predictions.
3. Excluded notebooks are completely set aside from the scored population.

### 4.2 Primary Common-Population Benchmark ($N = 62$)
Because architecture-specific prompt lengths caused differing numbers of oversized deferrals (21 in `llm_only`, 23 in `llm_with_context`, 12 in `hybrid`), raw full-population numbers represent different notebook sets. The primary scientific evaluation is therefore conducted on the **common intersection of 62 notebooks** scored by all four architectures.

### 4.3 Metric Definitions
For each category $c$:
- $\text{Precision}_c = \frac{\text{TP}_c}{\text{TP}_c + \text{FP}_c} \quad (\text{if } \text{TP} + \text{FP} = 0 \implies 0.0)$
- $\text{Recall}_c = \frac{\text{TP}_c}{\text{TP}_c + \text{FN}_c} \quad (\text{if } \text{TP} + \text{FN} = 0 \implies 0.0)$
- $\text{F1}_c = \frac{2 \cdot \text{Precision}_c \cdot \text{Recall}_c}{\text{Precision}_c + \text{Recall}_c} \quad (\text{if } P + R = 0 \implies 0.0)$
- $\text{Macro-F1} = \frac{\text{F1}_{\text{pre}} + \text{F1}_{\text{overlap}} + \text{F1}_{\text{multi}}}{3}$

---

## 5. Statistical Testing Protocol

### 5.1 Paired McNemar's Test
For paired binary classifications across conditions $A$ and $B$ on the identical $N = 62$ notebooks:
- Contingency table: $n_{01}$ (A wrong, B right), $n_{10}$ (A right, B wrong).
- Test statistic with continuity correction:
  $$\chi^2 = \frac{(|n_{10} - n_{01}| - 1)^2}{n_{10} + n_{01}}$$
- Two-sided exact binomial $p$-value computed via `scipy.stats.binomtest(min(n01, n10), n, 0.5)`.

### 5.2 Paired Bootstrap Confidence Intervals
- $B = 5,000$ paired bootstrap resamples of the 62 notebooks with replacement.
- Computes empirical $95\%$ percentile confidence interval for $\Delta = \text{Macro-F1}_B - \text{Macro-F1}_A$ and two-sided bootstrap $p$-value.

---

## 6. Offline Reproducibility Instructions

To reproduce all evaluations from frozen artifacts without live API calls:

```powershell
Set-Location "C:\Users\archy\OneDrive\Desktop\SEM 4\NLP\PIPELINEGAURDIAN"

# 1. Run unit and offline regression tests (160 passing tests)
.\.venv\Scripts\python.exe -m pytest tests/

# 2. Run common-population evaluation and statistical tests
.\.venv\Scripts\python.exe scratch/run_common_evaluation.py

# 3. Verify machine-readable evaluation artifact
Get-Item eval/phase10_common_evaluation.json
```

---
*Methodology locked and verified against repository source code.*
