# Phase 10 Publication Tables & LaTeX Artifacts (Reconciled Copy)

> **Audit Reconciliation Notice:** Reconciled against `origin/main` (`d150607`) on 2026-12-01. Tables 1 & 2 matched `eval/phase10_common_evaluation.json` and are preserved; Table 3 adds multiplicity-adjusted $p$-values and all 6 architecture pairs from `eval/statistical_results.json`; Table 4 fixes per-architecture exclusions and Groq `7,000 ITPM` / `1,000 OTPM` rate limits; Table 5 (Markdown & LaTeX) is corrected to match `eval/phase10_full_benchmark_results.json`.

---

## Table 1: Primary 4-Architecture Comparison ($N = 62$)

*(Matches `eval/phase10_common_evaluation.json` `architecture_metrics_common_N62`)*

| Architecture | Preprocessing ($F_1$, P / R) | Data Overlap ($F_1$, P / R) | Multi-Test ($F_1$, P / R) | Macro-$F_1$ |
| :--- | :---: | :---: | :---: | :---: |
| **Rule-Only** | 0.6923 (0.9000 / 0.5625) | 0.0000 (0.0000 / 0.0000) | 0.4348 (0.8333 / 0.2941) | **0.3757** |
| **LLM-Only** | 0.7111 (0.5517 / 1.0000) | 0.0000 (0.0000 / 0.0000) | 0.6122 (0.4688 / 0.8824) | **0.4411** |
| **LLM-with-Context** | **0.7442** (0.5926 / 1.0000) | 0.0000 (0.0000 / 0.0000) | **0.7391** (0.5862 / 1.0000) | **0.4944** |
| **Hybrid Routing** | 0.5000 (0.3333 / 1.0000) | **0.1000** (0.0625 / 0.2500) | 0.6522 (0.5172 / 0.8824) | **0.4174** |

---

## Table 2: Detailed Confusion Matrices ($N = 62$)

*(Matches `eval/phase10_common_evaluation.json` `architecture_metrics_common_N62`)*

| Architecture | Category | Pos | Neg | TP | FP | FN | TN |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Rule-Only** | Preprocessing | 16 | 46 | 9 | 1 | 7 | 45 |
| | Data Overlap | 4 | 58 | 0 | 4 | 4 | 54 |
| | Multi-Test | 17 | 45 | 5 | 1 | 12 | 44 |
| **LLM-Only** | Preprocessing | 16 | 46 | 16 | 13 | 0 | 33 |
| | Data Overlap | 4 | 58 | 0 | 6 | 4 | 52 |
| | Multi-Test | 17 | 45 | 15 | 17 | 2 | 28 |
| **LLM-with-Context** | Preprocessing | 16 | 46 | 16 | 11 | 0 | 35 |
| | Data Overlap | 4 | 58 | 0 | 4 | 4 | 54 |
| | Multi-Test | 17 | 45 | 17 | 12 | 0 | 33 |
| **Hybrid Routing** | Preprocessing | 16 | 46 | 16 | 32 | 0 | 14 |
| | Data Overlap | 4 | 58 | 1 | 15 | 3 | 43 |
| | Multi-Test | 17 | 45 | 15 | 14 | 2 | 31 |

---

## Table 3: Statistical Significance with Multiplicity Corrections ($N = 62$)

*Source: `eval/statistical_results.json` & `eval/phase10_common_evaluation.json` (`pairwise_bootstrap_macro_f1`). Holm/BH `(15)` covers the 5 planned pairs; `(18)` covers all 6 pairs.*

| Pair (A vs. B) | Category | $n_{00}/n_{01}/n_{10}/n_{11}$ | $\chi^2_{\text{cc}}$ | $p_{\text{raw}}$ | $p_{\text{Holm}}$ (15 / 18) | $p_{\text{BH}}$ (15 / 18) |
|---|---|---|---:|---:|---|---|
| `LLM-Only` vs. `LLM-w-Context` | `multi` | 11/8/1/42 | 4.0000 | **0.0391** | 0.4297 / 0.4688 | 0.1172 / 0.1004 |
| `Rule-Only` vs. `Hybrid` | `pre` | 1/7/31/23 | 13.9211 | **0.0001** | **0.0016 / 0.0018** | **0.0009 / 0.0007** |
| `Rule-Only` vs. `Hybrid` | `overlap` | 7/1/11/43 | 6.7500 | **0.0063** | 0.0825 / 0.0879 | **0.0238 / 0.0188** |
| `LLM-w-Context` vs. `Hybrid` | `pre` | 11/0/21/30 | 19.0476 | **<0.0001** | **0.0000 / 0.0000** | **0.0000 / 0.0000** |
| `LLM-w-Context` vs. `Hybrid` | `overlap` | 7/1/11/43 | 6.7500 | **0.0063** | 0.0825 / 0.0879 | **0.0238 / 0.0188** |
| `LLM-Only` vs. `Hybrid` *(extra)* | `pre` | 13/0/19/30 | 17.0526 | **<0.0001** | — / **0.0001** | — / **0.0000** |
| `LLM-Only` vs. `Hybrid` *(extra)* | `overlap` | 9/1/9/43 | 4.9000 | 0.0215 | — / 0.2793 | — / 0.0645 |

**Paired Bootstrap $\Delta\text{Macro-}F_1$ ($B=5{,}000$):** `LLM-w-Context - LLM-Only` = **+0.0533** $[+0.0125, +0.1027]$, $p = 0.0218$; `LLM-w-Context - Rule-Only` = $+0.1187$ $[-0.0043, +0.2523]$, $p = 0.0722$; `LLM-w-Context - Hybrid` = $+0.0770$ $[-0.0135, +0.1541]$, $p = 0.0726$.

---

## Table 4: Corpus Filtering Flow & Rate-Limit Deferrals (Reconciled)

| Stage | Notebooks ($N$) | Inclusion / Exclusion Criteria (`eval/phase9_manifest.json`, `eval/phase10_checkpoint.json`) |
| :--- | :---: | :--- |
| **Raw Yang et al. Corpus** | 100 | Open-source notebooks (`eval/yang_corpus/ground_truth/ground-truth.csv`) |
| **Excluded from Manifest** | 14 | 13 AST syntax parse failures + 1 raw > 28,000-char file (`2021-09-02/nb_1449.py`) |
| **Eligible Benchmark Manifest** | **86** | Frozen manifest (`eval/phase9_manifest.json`); `nb_334` routed to `repairs/` |
| **Evaluated in `rule_only`** | 86 | 86/86 scored (`86` runs succeeded, `0` deferred) |
| **Excluded in `llm_only`** | 21 | 7 preflight (`>7,000` ITPM est.) + 2 all-OTPM + 12 partial OTPM (`42` deferred runs) → **65** scored (`216` success runs) |
| **Excluded in `llm_with_context`** | 23 | 8 preflight (`>7,000` ITPM est.) + 2 all-OTPM + 13 partial OTPM (`51` deferred runs) → **63** scored (`207` success runs) |
| **Excluded in `hybrid`** | 12 | 7 preflight (`>7,000` ITPM est.) + 1 all-OTPM + 4 partial OTPM (`30` deferred runs) → **74** scored (`228` success runs) |
| **Union Excluded Across $\ge 1$ LLM Arch** | **24** | Non-random length/rate-limit exclusion under Groq 7,000 ITPM / 1,000 OTPM limits |
| **Strict Common Population** | **62** | Complete 4-architecture intersection (`62` × `1` + `62` × `3` × `3` = 620 common scored runs) |

---

## Table 5: Supplementary Descriptive Metrics on Unconstrained Populations (Reconciled)

*Source: `eval/phase10_full_benchmark_results.json`. Populations vary due to rate-limit deferrals; do not use for head-to-head comparisons.*

### Markdown Representation

| Architecture | Scored $N$ | Pre ($F_1$, P / R) | Overlap ($F_1$, P / R) | Multi ($F_1$, P / R) | Macro-$F_1$ |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Rule-Only** | 86 | 0.6250 (0.7692 / 0.5263) | 0.1667 (0.2000 / 0.1429) | 0.4324 (0.8889 / 0.2857) | **0.4080** |
| **LLM-Only** | 65 | 0.7347 (0.5806 / 1.0000) | 0.0000 (0.0000 / 0.0000) | 0.6296 (0.4857 / 0.8947) | **0.4548** |
| **LLM-with-Context** | 63 | 0.7556 (0.6071 / 1.0000) | 0.0000 (0.0000 / 0.0000) | 0.7391 (0.5862 / 1.0000) | **0.4982** |
| **Hybrid Routing** | 74 | 0.5000 (0.3333 / 1.0000) | 0.0952 (0.0625 / 0.2000) | 0.6897 (0.5556 / 0.9091) | **0.4283** |

### LaTeX Source (`table` + `booktabs`)

```latex
\begin{table}[t]
\centering
\caption{Supplementary Descriptive Performance on Unconstrained Notebook Populations}
\label{tab:unconstrained_results}
\begin{tabular}{lccccc}
\toprule
\textbf{Architecture} & $N$ & \textbf{Preprocessing} & \textbf{Data Overlap} & \textbf{Multi-Test} & \textbf{Macro-$F_1$} \\
& & $F_1$ (P / R) & $F_1$ (P / R) & $F_1$ (P / R) & \\
\midrule
Rule-Only        & 86 & 0.6250 (0.7692 / 0.5263) & 0.1667 (0.2000 / 0.1429) & 0.4324 (0.8889 / 0.2857) & 0.4080 \\
LLM-Only         & 65 & 0.7347 (0.5806 / 1.0000) & 0.0000 (0.0000 / 0.0000) & 0.6296 (0.4857 / 0.8947) & 0.4548 \\
LLM-with-Context & 63 & 0.7556 (0.6071 / 1.0000) & 0.0000 (0.0000 / 0.0000) & 0.7391 (0.5862 / 1.0000) & 0.4982 \\
Hybrid Routing   & 74 & 0.5000 (0.3333 / 1.0000) & 0.0952 (0.0625 / 0.2000) & 0.6897 (0.5556 / 0.9091) & 0.4283 \\
\bottomrule
\end{tabular}
\end{table}
```
