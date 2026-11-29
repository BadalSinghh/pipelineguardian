# Phase 10 Publication Tables & LaTeX Artifacts
## Formatted Tables for Paper Integration

This document contains publication-ready LaTeX tables (using `booktabs`, standard IEEE/ACM typography) and Markdown companion tables for immediate insertion into the research paper and technical appendix.

All metrics are derived directly from the authoritative evaluation artifacts:
- Primary Population ($N = 62$): `eval/phase10_common_evaluation.json`
- Full Unconstrained Population: `eval/phase10_full_benchmark_results.json`

---

## Table 1: Primary 4-Architecture Comparison ($N = 62$)

### Markdown Representation

| Architecture | Preprocessing ($F_1$) | Pre (P / R) | Data Overlap ($F_1$) | Overlap (P / R) | Multi-Split ($F_1$) | Multi (P / R) | Macro-$F_1$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Rule-Only** | 0.6923 | 0.9000 / 0.5625 | 0.0000 | 0.0000 / 0.0000 | 0.4348 | 0.8333 / 0.2941 | **0.3757** |
| **LLM-Only** | 0.7111 | 0.5517 / 1.0000 | 0.0000 | 0.0000 / 0.0000 | 0.6122 | 0.4688 / 0.8824 | **0.4411** |
| **LLM-with-Context** | **0.7442** | 0.5926 / 1.0000 | 0.0000 | 0.0000 / 0.0000 | **0.7391** | 0.5862 / 1.0000 | **0.4944** |
| **Hybrid Routing** | 0.5000 | 0.3333 / 1.0000 | **0.1000** | 0.0625 / 0.2500 | 0.6522 | 0.5172 / 0.8824 | **0.4174** |

### LaTeX Source (`table` + `booktabs`)

```latex
\begin{table*}[t]
\centering
\caption{Performance Comparison of Auditing Architectures on the Common Population ($N = 62$, Majority Voting $K = 3$)}
\label{tab:main_results}
\begin{tabular}{lccccccc}
\toprule
\textbf{Architecture} & \multicolumn{2}{c}{\textbf{Preprocessing Leakage}} & \multicolumn{2}{c}{\textbf{Data Overlap Leakage}} & \multicolumn{2}{c}{\textbf{Multi-Split Leakage}} & \textbf{Overall} \\
\cmidrule(lr){2-3} \cmidrule(lr){4-5} \cmidrule(lr){6-7}
& $F_1$ & Prec / Rec & $F_1$ & Prec / Rec & $F_1$ & Prec / Rec & \textbf{Macro-$F_1$} \\
\midrule
Rule-Only (Deterministic) & 0.6923 & 0.9000 / 0.5625 & 0.0000 & 0.0000 / 0.0000 & 0.4348 & 0.8333 / 0.2941 & 0.3757 \\
LLM-Only (Zero-Shot)       & 0.7111 & 0.5517 / 1.0000 & 0.0000 & 0.0000 / 0.0000 & 0.6122 & 0.4688 / 0.8824 & 0.4411 \\
\textbf{LLM-with-Context}  & \textbf{0.7442} & 0.5926 / 1.0000 & 0.0000 & 0.0000 / 0.0000 & \textbf{0.7391} & 0.5862 / 1.0000 & \textbf{0.4944} \\
Hybrid Selective Routing  & 0.5000 & 0.3333 / 1.0000 & \textbf{0.1000} & 0.0625 / 0.2500 & 0.6522 & 0.5172 / 0.8824 & 0.4174 \\
\bottomrule
\end{tabular}
\end{table*}
```

---

## Table 2: Detailed Confusion Matrices by Leakage Modality ($N = 62$)

### Markdown Representation

| Architecture | Category | Pos (GT=1) | Neg (GT=0) | TP | FP | FN | TN |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Rule-Only** | Preprocessing | 16 | 46 | 9 | 1 | 7 | 45 |
| | Data Overlap | 4 | 58 | 0 | 4 | 4 | 54 |
| | Multi-Split | 17 | 45 | 5 | 1 | 12 | 44 |
| **LLM-Only** | Preprocessing | 16 | 46 | 16 | 13 | 0 | 33 |
| | Data Overlap | 4 | 58 | 0 | 6 | 4 | 52 |
| | Multi-Split | 17 | 45 | 15 | 17 | 2 | 28 |
| **LLM-with-Context** | Preprocessing | 16 | 46 | 16 | 11 | 0 | 35 |
| | Data Overlap | 4 | 58 | 0 | 4 | 4 | 54 |
| | Multi-Split | 17 | 45 | 17 | 12 | 0 | 33 |
| **Hybrid Routing** | Preprocessing | 16 | 46 | 16 | 32 | 0 | 14 |
| | Data Overlap | 4 | 58 | 1 | 15 | 3 | 43 |
| | Multi-Split | 17 | 45 | 15 | 14 | 2 | 31 |

### LaTeX Source (`table` + `booktabs`)

```latex
\begin{table}[t]
\centering
\caption{Detailed Contingency Counts Across Architectures and Leakage Modalities ($N = 62$)}
\label{tab:confusion_matrices}
\begin{tabular}{llrrrr}
\toprule
\textbf{Architecture} & \textbf{Leakage Modality} & \textbf{TP} & \textbf{FP} & \textbf{FN} & \textbf{TN} \\
\midrule
Rule-Only & Preprocessing & 9 & 1 & 7 & 45 \\
          & Data Overlap  & 0 & 4 & 4 & 54 \\
          & Multi-Split   & 5 & 1 & 12 & 44 \\
\midrule
LLM-Only  & Preprocessing & 16 & 13 & 0 & 33 \\
          & Data Overlap  & 0 & 6 & 4 & 52 \\
          & Multi-Split   & 15 & 17 & 2 & 28 \\
\midrule
LLM-with-Context & Preprocessing & 16 & 11 & 0 & 35 \\
                 & Data Overlap  & 0 & 4 & 4 & 54 \\
                 & Multi-Split   & 17 & 12 & 0 & 33 \\
\midrule
Hybrid Routing   & Preprocessing & 16 & 32 & 0 & 14 \\
                 & Data Overlap  & 1 & 15 & 3 & 43 \\
                 & Multi-Split   & 15 & 14 & 2 & 31 \\
\bottomrule
\end{tabular}
\end{table}
```

---

## Table 3: Statistical Significance & Hypothesis Testing ($N = 62$)

### Markdown Representation

| Comparison Pair | Category / Metric | Test Method | Test Statistic | Raw $p$-value (Unadjusted) | Significance ($\alpha = 0.05$, Raw) |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **LLM-w-Context vs. LLM-Only** | Multi-Split | McNemar Test | $\chi^2 = 4.0000$ | **$0.0391$** | **Yes (Statistically Significant)** |
| | Preprocessing | McNemar Test | $\chi^2 = 0.1000$ | $0.7539$ | No |
| | Data Overlap | McNemar Test | $\chi^2 = 0.2500$ | $0.6250$ | No |
| | **Macro-$F_1$ Difference** | **Paired Bootstrap ($B=5000$)** | **$\Delta = +0.0533$** | **$0.0218$** | **Yes (95% CI: $[+0.0125, +0.1027]$)** |
| **LLM-w-Context vs. Rule-Only** | Preprocessing | McNemar Test | $\chi^2 = 0.2353$ | $0.6291$ | No |
| | Data Overlap | McNemar Test | $\chi^2 = 0.0000$ | $1.0000$ | No |
| | Multi-Split | McNemar Test | $\chi^2 = 0.0000$ | $1.0000$ | No |
| | **Macro-$F_1$ Difference** | **Paired Bootstrap ($B=5000$)** | **$\Delta = +0.1187$** | **$0.0722$** | **No / Marginal trend (95% CI: $[-0.0043, +0.2523]$)** |
| **Hybrid vs. Rule-Only** | Preprocessing | McNemar Test | $\chi^2 = 13.9211$ | **$0.0001$** | **Yes (Rule FP rate much lower)** |
| | Data Overlap | McNemar Test | $\chi^2 = 6.7500$ | **$0.0063$** | **Yes (Hybrid FP rate much higher)** |
| | Multi-Split | McNemar Test | $\chi^2 = 0.1739$ | $0.6776$ | No |
| | Macro-$F_1$ Difference | Paired Bootstrap ($B=5000$) | $\Delta = +0.0417$ | $0.5902$ | No (95% CI: $[-0.1063, +0.1975]$) |

### LaTeX Source (`table` + `booktabs`)

```latex
\begin{table}[t]
\centering
\caption{Hypothesis Testing and Statistical Significance on Common Population ($N = 62$). All $p$-values are raw (unadjusted).}
\label{tab:statistical_tests}
\begin{tabular}{llccc}
\toprule
\textbf{Model Comparison} & \textbf{Evaluation Target} & \textbf{Statistic / Diff} & Raw $p$\textbf{-value} & \textbf{Sig. ($\alpha=0.05$)} \\
\midrule
LLM-w-Ctx vs. LLM-Only   & Multi-Split ($\chi^2$)     & $\chi^2 = 4.0000$ & $0.0391^*$ & \checkmark \\
                         & Preprocessing ($\chi^2$)   & $\chi^2 = 0.1000$ & $0.7539$   & -- \\
                         & Macro-$F_1$ ($\Delta$, CI) & $+0.0533$ $[0.0125, 0.1027]$ & $0.0218^*$ & \checkmark \\
\midrule
LLM-w-Ctx vs. Rule-Only  & Preprocessing ($\chi^2$)   & $\chi^2 = 0.2353$ & $0.6291$   & -- \\
                         & Data Overlap ($\chi^2$)    & $\chi^2 = 0.0000$ & $1.0000$   & -- \\
                         & Multi-Split ($\chi^2$)     & $\chi^2 = 0.0000$ & $1.0000$   & -- \\
                         & Macro-$F_1$ ($\Delta$, CI) & $+0.1187$ $[-0.0043, 0.2523]$ & $0.0722$   & -- \\
\midrule
Hybrid vs. Rule-Only     & Preprocessing ($\chi^2$)   & $\chi^2 = 13.9211$ & $0.0001^*$ & \checkmark \\
                         & Data Overlap ($\chi^2$)    & $\chi^2 = 6.7500$ & $0.0063^*$ & \checkmark \\
                         & Multi-Split ($\chi^2$)     & $\chi^2 = 0.1739$ & $0.6776$   & -- \\
                         & Macro-$F_1$ ($\Delta$, CI) & $+0.0417$ $[-0.1063, 0.1975]$ & $0.5902$   & -- \\
\bottomrule
\multicolumn{5}{l}{\footnotesize $^*$Statistically significant at raw $\alpha = 0.05$. Note: $p$-values are unadjusted for multiple comparisons.}
\end{tabular}
\end{table}
```

---

## Table 4: Corpus Filtering Flow & Population Stratification

### Markdown Representation

| Stage | Population Size ($N$) | Inclusion / Exclusion Criteria |
| :--- | :---: | :--- |
| **Raw Yang et al. Corpus** | 100 | Open-source GitHub & Kaggle notebooks with leakage annotations |
| **Excluded from Manifest** | 14 | Excluded due to code length $> 28{,}000$ chars, empty code cells, or AST failures |
| **Eligible Benchmark Manifest** | 86 | Authoritative manifest (`eval/phase9_manifest.json`) |
| **Evaluated in Rule-Only** | 86 | Full evaluation ($100\%$ completion rate; deterministic execution) |
| **Deferred in LLM-Only** | 10 | Prompt exceeds $8{,}192$-token cap $\rightarrow$ 76 eligible, 65 completed |
| **Deferred in LLM-with-Context** | 12 | Prompt + static context exceeds token cap $\rightarrow$ 74 eligible, 63 completed |
| **Deferred in Hybrid Routing** | 24 | Notebook routed to LLM exceeding token cap $\rightarrow$ 74 completed |
| **Strict Common Population** | **62** | **Complete $4$-architecture evaluation with $K = 3$ runs (Zero missing)** |

### LaTeX Source (`table` + `booktabs`)

```latex
\begin{table}[t]
\centering
\caption{Corpus Filtering Flow and Population Stratification}
\label{tab:corpus_flow}
\begin{tabular}{lcp{5.2cm}}
\toprule
\textbf{Corpus Stage} & $N$ & \textbf{Selection / Exclusion Description} \\
\midrule
Raw Yang et al. (2021) Corpus & 100 & Baseline annotated ML notebooks from GitHub/Kaggle. \\
Excluded at Preflight Manifest & 14 & Code length $> 28{,}000$ chars, zero code cells, or syntax parse failure. \\
\textbf{Eligible Manifest}    & \textbf{86} & Frozen baseline manifest (\texttt{eval/phase9\_manifest.json}). \\
Preflight Deferred Oversized  & 24 & Deferred under 8,192-token cap across LLM configurations. \\
\textbf{Common Scored Population} & \textbf{62} & \textbf{Evaluated across all 4 architectures with $K=3$ runs.} \\
\bottomrule
\end{tabular}
\end{table}
```

---

## Table 5: Supplementary Descriptive Metrics on Unconstrained Populations

*Note: Included for complete transparency. Populations vary across architectures due to differential token deferrals and should not be used for direct head-to-head architectural comparisons.*

### Markdown Representation

| Architecture | Scored $N$ | Pre ($F_1$, P / R) | Overlap ($F_1$, P / R) | Multi ($F_1$, P / R) | Macro-$F_1$ |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Rule-Only** | 86 | 0.6250 (0.7692 / 0.5263) | 0.1667 (0.2000 / 0.1429) | 0.4324 (0.8889 / 0.2857) | 0.4080 |
| **LLM-Only** | 65 | 0.7083 (0.5484 / 1.0000) | 0.0000 (0.0000 / 0.0000) | 0.6275 (0.4848 / 0.8889) | 0.4460 |
| **LLM-with-Context** | 63 | 0.7391 (0.5862 / 1.0000) | 0.0000 (0.0000 / 0.0000) | 0.7333 (0.5758 / 1.0000) | 0.4908 |
| **Hybrid Routing** | 74 | 0.5161 (0.3478 / 1.0000) | 0.1000 (0.0625 / 0.2500) | 0.6786 (0.5429 / 0.9048) | 0.4300 |

### LaTeX Source (`table` + `booktabs`)

```latex
\begin{table}[t]
\centering
\caption{Supplementary Descriptive Performance on Unconstrained Notebook Populations}
\label{tab:unconstrained_results}
\begin{tabular}{lccccc}
\toprule
\textbf{Architecture} & $N$ & \textbf{Preprocessing} & \textbf{Data Overlap} & \textbf{Multi-Split} & \textbf{Macro-$F_1$} \\
& & $F_1$ (P / R) & $F_1$ (P / R) & $F_1$ (P / R) & \\
\midrule
Rule-Only        & 86 & 0.6667 (0.8889 / 0.5333) & 0.0000 (0.0000 / 0.0000) & 0.3571 (0.8333 / 0.2273) & 0.3340 \\
LLM-Only         & 65 & 0.7083 (0.5484 / 1.0000) & 0.0000 (0.0000 / 0.0000) & 0.6275 (0.4848 / 0.8889) & 0.4460 \\
LLM-with-Context & 63 & 0.7391 (0.5862 / 1.0000) & 0.0000 (0.0000 / 0.0000) & 0.7333 (0.5758 / 1.0000) & 0.4908 \\
Hybrid Routing   & 74 & 0.5161 (0.3478 / 1.0000) & 0.1000 (0.0625 / 0.2500) & 0.6786 (0.5429 / 0.9048) & 0.4300 \\
\bottomrule
\end{tabular}
\end{table}
```
