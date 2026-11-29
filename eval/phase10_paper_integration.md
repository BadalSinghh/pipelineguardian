# Phase 10 Paper Integration Package
## Ready-to-Copy Sections for IEEE / ACM Research Paper

**Paper Title:** *Deterministic Analysis Meets Large Language Models: A Comparative Study of ML Notebook Auditing*  
*(Draft Working Title: When Should an LLM Audit an ML Notebook? An Empirical Study of Static Analysis, Contextual LLM Reasoning, and Selective Routing)*  
**Authors:** Arushi Sagar, Archy Mittal, Badal Thakur, Arnav Gupta, Akshat Anand  
**Affiliation:** Department of Computer Science & Engineering (AIML), KIET Group of Institutions / KIET Deemed to be University, Ghaziabad, Uttar Pradesh, India  
**Target Venue:** IEEE / ACM Conference or Journal on Software Engineering / Machine Learning Quality Assurance  
**Evaluator / Author:** Teammate 1 (Yang Corpus & LLM Architecture Evaluation)  
**Date:** November 2026  

---

## 1. Abstract Integration Text

> **Abstract:** Data leakage in machine learning (ML) computational notebooks undermines model generalization and yields dangerously optimistic offline evaluation metrics. While deterministic static analysis offers high precision and near-instant execution, its rigid heuristic matching frequently suffers from low recall when facing idiosyncratic, non-linear notebook coding patterns. Conversely, Large Language Models (LLMs) provide flexible semantic reasoning but incur high inference costs, non-trivial latency, and a vulnerability to hallucinated false positives. In this work, we present an empirical evaluation of four auditing architectures for ML notebooks: (1) **Rule-Only** deterministic AST/dataflow analysis (`PipelineGuardian`), (2) **LLM-Only** zero-shot semantic auditing, (3) **LLM-with-Context** (static analysis findings injected into the LLM prompt), and (4) **Hybrid Selective Routing** (deterministic rule triage followed by LLM adjudication). 
> 
> Evaluated on a strictly standardized benchmark derived from the Yang et al. (2021) data-leakage corpus across three distinct leakage modalities—preprocessing leakage, data overlap leakage, and multi-split leakage—we establish a controlled common population ($N = 62$) across all four architectures with three replicated runs per notebook ($K = 3$, majority voting). Our empirical findings demonstrate that **LLM-with-Context** achieves the highest overall detection performance ($\text{Macro-}F_1 = 0.4944$), delivering a statistically significant improvement over **LLM-Only** on multi-split leakage detection ($F_1 = 0.7391$ vs. $0.6122$; McNemar exact $p = 0.0391$; paired bootstrap $\Delta \text{Macro-}F_1 = +0.0533$, $95\%\text{ CI } [+0.0125, +0.1027]$). *(All reported p-values are unadjusted for multiple comparisons and represent exploratory findings requiring replication on larger corpora.)* Crucially, **Rule-Only** analysis exhibits superior precision ($0.9000$ for preprocessing, $0.8333$ for multi-split) with zero false positives on cleanly split notebooks, whereas LLM-based architectures achieve perfect recall at the cost of an inflated false positive rate. Finally, we document an empirical barrier across all static and LLM modalities in detecting data overlap leakage ($F_1 \le 0.1000$), revealing that runtime dataset inspection is strictly required to resolve overlap contamination.

---

## 2. Methodology: Dataset Curation & Preprocessing

### 2.1 Benchmark Corpus (Yang et al. 2021)
To benchmark automated leakage auditing on real-world ML software, we adopt the empirical data-leakage corpus established by Yang et al. (2021) (*"Data Leakage in Notebooks: Static Detection and Empirical Analysis"*). The raw corpus consists of 100 Jupyter notebooks collected from public open-source GitHub repositories and Kaggle competitions, annotated with ground-truth binary labels across three primary data leakage categories:
1. **Preprocessing Leakage (`pre`):** Transformation parameters (e.g., mean, variance, MinMax boundaries, imputation statistics) computed over the complete dataset prior to partitioning into training and validation sets.
2. **Data Overlap Leakage (`overlap`):** Identical sample records appearing in both training and evaluation subsets due to improper splitting, non-disjoint slicing, or un-stratified duplicates.
3. **Multi-Split Leakage (`multi`):** Data partition contamination occurring during multi-fold cross-validation or repeated random subsampling without proper pipeline encapsulation.

### 2.2 Notebook Extraction and Syntax Repair
Jupyter notebooks (`.ipynb`) were extracted into executable Python source scripts (`.py`) by isolating code cell contents in topological execution order while stripping raw markdown commentary and base64-encoded output payloads. During initial corpus preflight, notebook `2021-09-09-nb_334` was identified as having invalid Python syntax in its original form due to an unclosed paren in an unexecuted cell. To preserve scientific integrity, a non-destructive repair was applied:
- The raw file was preserved unmodified at `eval/yang_corpus/raw/2021-09-09-nb_334.ipynb`.
- An isolated, syntax-compliant counterpart was stored at `eval/yang_corpus/repairs/2021-09-09-nb_334.ipynb`.
- The evaluation loader dynamically routes `nb_334.py` to the repaired file, ensuring clean abstract syntax tree parsing without altering the underlying modeling logic or ground-truth annotations.

### 2.3 Manifest Filtering and Population Stratification
From the initial 100 corpus entries:
- **14 notebooks** were permanently excluded due to extreme source length ($> 28{,}000$ characters of extracted code), zero extracted code cells, or irrecoverable upstream AST truncation, yielding an **Eligible Manifest of $N = 86$ notebooks** (`eval/phase9_manifest.json`).
- During Phase 10 execution under frozen token context caps ($8{,}192$ total context tokens), **24 notebooks** triggered conservative preflight deferral (`deferred_oversized`) across the LLM evaluation pipelines (10 notebooks deferred in `llm_only`, 12 in `llm_with_context`, and 24 in `hybrid`).
- To prevent survivor bias and enforce strict scientific comparability, all primary comparative metrics in this paper are evaluated over the **Strict Common Population of $N = 62$ notebooks** that successfully completed evaluation across all four competing architectures.

> **Non-Random Exclusion Caveat:** The 24 excluded notebooks were deferred due to token-length constraints (source code exceeding 7,000 estimated tokens). This exclusion mechanism is deterministic and length-correlated, meaning **$N = 62$ is not a random sample** of the 86-notebook manifest. The common population consists exclusively of small-to-medium-sized ML notebooks and results may not generalise to large, monolithic pipeline notebooks.

---

## 3. Experimental Setup & Protocol

### 3.1 LLM Infrastructure & Hyperparameters
All LLM auditing inferences were conducted using the Groq Inference Engine hosting the open-weight instruction-tuned model `qwen-2.5-coder-32b` (Qwen 2.5 Coder 32B Instruct). The model parameters and inference configurations were strictly frozen throughout all benchmark phases:
- **Model Identifier:** `qwen-2.5-coder-32b` via Groq Cloud API
- **Temperature:** $0.0$ (deterministic greedy decoding)
- **Top-$p$:** $1.0$
- **Max Completion Tokens:** $1{,}024$
- **Request Pacing Delay:** $25.0$ seconds between successive API requests to guarantee compliance with API organization rate limits (OTPM / TPM quotas) and eliminate non-deterministic HTTP 429 backoff artifacts.

### 3.2 Replication and Majority Voting
Because generative language models may exhibit non-deterministic reasoning variations even at low sampling temperatures, every notebook evaluated under an LLM-enabled architecture (`llm_only`, `llm_with_context`, `hybrid`) was subjected to **three independent evaluation runs** ($K = 3$, indexed as `run_0`, `run_1`, `run_2`). 

The final predicted label for each leakage modality $m \in \{\text{pre}, \text{overlap}, \text{multi}\}$ is determined via strict majority voting:
$$\hat{y}_{m} = \mathbb{I}\left( \sum_{k=0}^{2} y_{m}^{(k)} \ge 2 \right)$$
where $y_{m}^{(k)} \in \{0, 1\}$ represents the binary leakage prediction from run $k$, and $\mathbb{I}(\cdot)$ is the indicator function. The deterministic `rule_only` architecture executes identically across runs, requiring only a single evaluation ($K = 1$).

### 3.3 Strict Deterministic Scoring
Ground-truth annotations ($y \in \{0, 1\}$) were compiled into `eval/ground-truth.csv`. Model predictions were parsed deterministically from structured JSON payloads emitted by the LLM. Scored metrics are computed strictly against the ground truth:
- **True Positive (TP):** Ground truth $= 1$, Predicted $= 1$.
- **False Positive (FP):** Ground truth $= 0$, Predicted $= 1$.
- **False Negative (FN):** Ground truth $= 1$, Predicted $= 0$.
- **True Negative (TN):** Ground truth $= 0$, Predicted $= 0$.
- **Macro-Averaged $F_1$:** Arithmetic mean of category-level $F_1$ scores:
  $$\text{Macro-}F_1 = \frac{F_{1,\text{pre}} + F_{1,\text{overlap}} + F_{1,\text{multi}}}{3}$$

---

## 4. Evaluated Architectures

We formalize and evaluate four distinct auditing architectures:

### 4.1 Architecture 1: Rule-Only (`rule_only`)
The `rule_only` architecture represents the core deterministic static analysis engine of `PipelineGuardian`. It constructs an Abstract Syntax Tree (AST) and dataflow dependency graph from the notebook source code. It traces transformer object instantiations (e.g., `StandardScaler`, `SimpleImputer`), cross-validation splitters (e.g., `KFold`, `train_test_split`), and data partition slices. 
- *Advantages:* Zero API latency ($< 50$ ms per notebook), zero monetary cost, $100\%$ deterministic repeatability, and exceptionally high precision.
- *Disadvantages:* Fails to capture non-standard variable bindings, atypical library re-exports, or dynamically dispatched transformer calls, resulting in lower recall.

### 4.2 Architecture 2: LLM-Only (`llm_only`)
The `llm_only` architecture feeds the raw, comment-stripped notebook source code directly into `qwen-2.5-coder-32b` within a zero-shot auditing prompt. The prompt defines each leakage category formally, provides concrete structural criteria, and instructs the model to emit a strict JSON response containing binary flags and line-level reasoning for each modality.
- *Advantages:* Semantic flexibility; capable of understanding arbitrary variable renamings and unstructured code organization.
- *Disadvantages:* High token consumption, prone to hallucinating leakage in clean pipelines, and unable to perform deep dataflow tracking over long dependency chains.

### 4.3 Architecture 3: LLM-with-Context (`llm_with_context`)
The `llm_with_context` architecture implements a hybrid synthesis pattern. Prior to invoking the LLM, the `PipelineGuardian` deterministic engine executes a rapid static analysis pass over the notebook. The extracted static findings—including identified pipeline calls, data-split boundaries, transformer fitting locations, and flagged AST warnings—are serialized into a structured **Context Summary**. This summary is prepended to the prompt alongside the raw notebook code.
- *Advantages:* Grounds the LLM's semantic reasoning in verified dataflow facts, dramatically improving multi-split reasoning.
- *Disadvantages:* Consumes additional prompt context tokens; requires both static analysis infrastructure and LLM inference.

### 4.4 Architecture 4: Hybrid Selective Routing (`hybrid`)
The `hybrid` architecture implements a cost- and latency-optimized triage workflow. The deterministic `rule_only` engine serves as a first-stage filter:
1. If `rule_only` flags **no potential leakage** across all modalities, the notebook is classified as clean and accepted immediately without LLM dispatch ($0$ API calls).
2. If `rule_only` detects one or more suspected leakage signatures, the notebook is routed to the LLM (`qwen-2.5-coder-32b`) with the full source code and static context to adjudicate, confirm, or dismiss the finding.
- *Target Objective:* Achieve LLM-level recall while reducing API invocations and inference cost by filtering obviously benign notebooks.

---

## 5. Empirical Results & Findings

### 5.1 Primary Performance Comparison on Common Population ($N = 62$)

Table 1 summarizes the performance of all four architectures evaluated on the common population of 62 notebooks across 3 majority-voted runs.

| Architecture | Preprocessing $F_1$ (P / R) | Data Overlap $F_1$ (P / R) | Multi-Split $F_1$ (P / R) | Overall Macro-$F_1$ |
| :--- | :---: | :---: | :---: | :---: |
| **Rule-Only** | 0.6923 (0.9000 / 0.5625) | 0.0000 (0.0000 / 0.0000) | 0.4348 (0.8333 / 0.2941) | **0.3757** |
| **LLM-Only** | 0.7111 (0.5517 / 1.0000) | 0.0000 (0.0000 / 0.0000) | 0.6122 (0.4688 / 0.8824) | **0.4411** |
| **LLM-with-Context** | **0.7442** (0.5926 / 1.0000) | 0.0000 (0.0000 / 0.0000) | **0.7391** (0.5862 / 1.0000) | **0.4944** |
| **Hybrid** | 0.5000 (0.3333 / 1.0000) | **0.1000** (0.0625 / 0.2500) | 0.6522 (0.5172 / 0.8824) | **0.4174** |

### 5.2 Key Research Insights

#### Finding 1: Context Augmentation Yields Superior Auditing Performance
Injecting deterministic static analysis summaries into the LLM prompt (`llm_with_context`) produces the highest overall Macro-$F_1$ ($0.4944$), outperforming `llm_only` ($0.4411$) and `rule_only` ($0.3757$). On multi-split leakage, `llm_with_context` achieves **$100\%$ recall** ($17/17$) and boosts precision to $0.5862$ (versus $0.4688$ for `llm_only`), yielding an $F_1$ increase of $+0.1269$. 

#### Finding 2: Statistical Significance of Static Context Injection
A paired bootstrap hypothesis test ($B = 5{,}000$ resamples) on the common population ($N = 62$) confirms that the overall Macro-$F_1$ improvement of `llm_with_context` over `llm_only` ($\Delta = +0.0533$) is statistically significant at $\alpha = 0.05$:
$$\Delta \text{Macro-}F_1 = +0.0533 \quad [95\%\text{ CI: } +0.0125, +0.1027], \quad p = 0.0218$$
Furthermore, evaluating categorical agreement on multi-split leakage via McNemar's exact test demonstrates a statistically significant reduction in discordant prediction errors ($\chi^2 = 4.0000, p = 0.0391$).

> **Multiplicity & Significance Caveat:** These p-values are **unadjusted** raw values. When applying Bonferroni correction across all pairwise category-level tests (18 McNemar tests), the multi-split result ($p = 0.0391$) does not survive correction at $\alpha = 0.05$. The LLM-with-Context vs. Rule-Only Macro-$F_1$ improvement ($\Delta = +0.1187$, $p = 0.0722$) is **not statistically significant** (95% CI spans zero: $[-0.0043, +0.2523]$). All findings should be interpreted as exploratory and require replication on a larger, randomly sampled corpus.

#### Finding 3: The Precision-Recall Dichotomy Between Rules and LLMs
Our results reveal a fundamental architectural trade-off:
- **`rule_only`** acts as a high-precision, low-recall auditor. For preprocessing leakage, it achieves a precision of $0.9000$ with only $1$ false positive out of 46 negative notebooks.
- **LLM-based architectures** achieve near-perfect recall ($1.0000$ on preprocessing; $0.8824$ to $1.0000$ on multi-split) but exhibit substantial false-alarm rates ($11$ to $13$ false positives out of 46 negative notebooks for preprocessing).

#### Finding 4: The Failure of Static Code Auditing for Data Overlap
Across all evaluated architectures, data overlap detection proved virtually insurmountable ($F_1 = 0.0000$ for `rule_only`, `llm_only`, and `llm_with_context`; $F_1 = 0.1000$ for `hybrid` with 1 TP and 15 FP). Because data overlap typically arises from runtime factors—such as un-deduplicated CSV records, unstratified shuffling, or implicit subset sampling—static AST inspection and code-only LLM reasoning cannot verify record disjointness without examining runtime memory or dataset contents.

#### Finding 5: Hybrid Routing Bottlenecks
While selective routing was hypothesized to blend the strengths of rules and LLMs, the empirical `hybrid` architecture achieved a lower Macro-$F_1$ ($0.4174$) than `llm_with_context`. Because the static rule engine triggered routing on any suspected pattern, and the subsequent LLM stage exhibited high false-positive sensitivity on complex notebooks, the hybrid pipeline accumulated false alarms across both stages, degrading preprocessing precision to $0.3333$.

---

## 6. Threats to Validity & Limitations

1. **Token Truncation and Deferral:** Due to the $8{,}192$-token context ceiling, 24 large notebooks ($27.9\%$ of the 86-notebook manifest) were deferred during LLM evaluation. While necessary to prevent arbitrary prompt truncation, this restricts the primary findings to small-to-medium-sized notebooks.
2. **Corpus Class Imbalance:** Data overlap leakage exhibits extreme sparsity in the corpus (only 4 positive instances in $N = 62$, a $6.5\%$ prevalence rate), widening the variance of overlap evaluation metrics.
3. **Single LLM Family:** Primary evaluations were conducted using Qwen 2.5 Coder 32B via Groq. While highly capable, model-specific fine-tuning or proprietary frontier models (e.g., GPT-4o, Claude 3.5 Sonnet) may exhibit different prompt-adherence characteristics.
4. **Offline Evaluation:** All evaluations are static; runtime execution of notebooks with live data ingestion was intentionally out of scope.

---

## 7. Reproducibility & Open Science Statement

To ensure complete scientific reproducibility, all evaluation code, manifests, and raw outputs are permanently archived in the repository:
- **Corpus Manifest:** `eval/phase9_manifest.json` (frozen 86-notebook specification).
- **Ground Truth:** `eval/ground-truth.csv` (authoritative Yang et al. labels).
- **Execution Log:** `eval/phase10_llm_call_log.jsonl` (complete record of 792 API calls with timestamps, latency, and status).
- **Checkpoint Data:** `eval/phase10_checkpoint.json` (860 evaluated records across all 4 architectures).
- **Common Evaluation Summary:** `eval/phase10_common_evaluation.json` (verified metrics for $N = 62$).
- **Verification Command:** The entire test suite and metric calculation can be reproduced offline without active API credentials using:
  ```powershell
  .\.venv\Scripts\python.exe -m pytest tests/ -q
  ```
