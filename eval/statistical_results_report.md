# Statistical Evaluation Report (Phase 10 Common Set, N = 62)

**Source Artifact:** [`eval/phase10_common_evaluation.json`](file:///d:/pipelineguardian/eval/phase10_common_evaluation.json)  
**Verified Using:** `eval.yang_eval.compare_architectures()` and `eval.yang_eval.mcnemar_test()`  
**Reconciliation Status:** Exact match across all 18 pairwise category tests (0 mismatches)

## 1. Population & Telemetry Caveats
- **Eligible Manifest:** 86 notebooks (from 100 Yang corpus rows; 14 pre-benchmark exclusions).
- **Common Scored Intersection:** $N = 62$ notebooks validly scored across all four architectures.
- **Excluded Notebooks:** 24 notebooks deferred due to length/token-driven limits (Groq 7,000 ITPM preflight cap or 1,000 OTPM 429). **This is a non-random length-biased exclusion**, so results apply strictly to the $N=62$ common subset.
- **Telemetry Note:** Actual API token counts were not logged in `eval/phase10_llm_call_log.jsonl` (only preflight character/token estimates exist for deferred items).

## 2. Paired McNemar Comparisons (5 Required Pairs, 15 Tests)

Each table cell compares per-notebook correctness (`prediction == ground_truth`) on the $N = 62$ common set:
- $n_{00}$: both wrong, $n_{01}$: A wrong / B right, $n_{10}$: A right / B wrong, $n_{11}$: both right ($n_{00}+n_{01}+n_{10}+n_{11}=62$).
- $\chi^2_{\text{cc}}$: Edwards continuity-corrected statistic $(|n_{10}-n_{01}|-1)^2 / (n_{01}+n_{10})$.
- $p_{\text{raw}}$: exact two-sided binomial test on discordant pairs ($n_{01}+n_{10}$).
- $p_{\text{Holm}}$ / $p_{\text{BH}}$: Holm-Bonferroni (FWER) and Benjamini-Hochberg (FDR) adjusted across the 15 planned comparisons.

| Comparison (A vs B) | Category | $n_{00}$ | $n_{01}$ | $n_{10}$ | $n_{11}$ | Disc. ($n$) | $\chi^2_{\text{cc}}$ | $p_{\text{raw}}$ | $p_{\text{Holm}}$ (15) | $p_{\text{BH}}$ (15) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Rule-only vs LLM-only | Preprocessing | 1 | 7 | 12 | 42 | 19 | 0.8421 | 0.3593 | 1.0000 | 0.6737 |
| Rule-only vs LLM-only | Data Overlap | 6 | 2 | 4 | 50 | 6 | 0.1667 | 0.6875 | 1.0000 | 0.8594 |
| Rule-only vs LLM-only | Multi-Test | 3 | 10 | 16 | 33 | 26 | 0.9615 | 0.3269 | 1.0000 | 0.6737 |
| Rule-only vs LLM-with-context | Preprocessing | 1 | 7 | 10 | 44 | 17 | 0.2353 | 0.6291 | 1.0000 | 0.8594 |
| Rule-only vs LLM-with-context | Data Overlap | 5 | 3 | 3 | 51 | 6 | 0.0000 | 1.0000 | 1.0000 | 1.0000 |
| Rule-only vs LLM-with-context | Multi-Test | 0 | 13 | 12 | 37 | 25 | 0.0000 | 1.0000 | 1.0000 | 1.0000 |
| Rule-only vs Hybrid | Preprocessing | 1 | 7 | 31 | 23 | 38 | 13.9211 | 0.0001 | 0.0016 | 0.0009 |
| Rule-only vs Hybrid | Data Overlap | 7 | 1 | 11 | 43 | 12 | 6.7500 | 0.0063 | 0.0825 | 0.0238 |
| Rule-only vs Hybrid | Multi-Test | 3 | 10 | 13 | 36 | 23 | 0.1739 | 0.6776 | 1.0000 | 0.8594 |
| LLM-only vs LLM-with-context | Preprocessing | 7 | 6 | 4 | 45 | 10 | 0.1000 | 0.7539 | 1.0000 | 0.8699 |
| LLM-only vs LLM-with-context | Data Overlap | 7 | 3 | 1 | 51 | 4 | 0.2500 | 0.6250 | 1.0000 | 0.8594 |
| LLM-only vs LLM-with-context | Multi-Test | 11 | 8 | 1 | 42 | 9 | 4.0000 | 0.0391 | 0.4297 | 0.1172 |
| LLM-with-context vs Hybrid | Preprocessing | 11 | 0 | 21 | 30 | 21 | 19.0476 | < 0.0001 (9.54e-07) | 0.0000 | 0.0000 |
| LLM-with-context vs Hybrid | Data Overlap | 7 | 1 | 11 | 43 | 12 | 6.7500 | 0.0063 | 0.0825 | 0.0238 |
| LLM-with-context vs Hybrid | Multi-Test | 9 | 3 | 7 | 43 | 10 | 0.9000 | 0.3438 | 1.0000 | 0.6737 |

### Additional Pair Returned by `compare_architectures()` (`LLM-only vs Hybrid`)

| Comparison (A vs B) | Category | $n_{00}$ | $n_{01}$ | $n_{10}$ | $n_{11}$ | Disc. ($n$) | $\chi^2_{\text{cc}}$ | $p_{\text{raw}}$ | $p_{\text{Holm}}$ (18) | $p_{\text{BH}}$ (18) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| LLM-only vs Hybrid | Preprocessing | 13 | 0 | 19 | 30 | 19 | 17.0526 | < 0.0001 (3.81e-06) | 0.0001 | 0.0000 |
| LLM-only vs Hybrid | Data Overlap | 9 | 1 | 9 | 43 | 10 | 4.9000 | 0.0215 | 0.2793 | 0.0645 |
| LLM-only vs Hybrid | Multi-Test | 13 | 6 | 3 | 40 | 9 | 0.4444 | 0.5078 | 1.0000 | 0.8250 |

## 3. Verification of Statistical Details & Edge Cases

1. **Contingency Tables & Sample Alignment:** Every comparison sums cleanly to $n_{00} + n_{01} + n_{10} + n_{11} = 62$ with identical sorted `nb_id` alignment across all 4 conditions.
2. **Exact Binomial vs. Continuity-Corrected $\chi^2$:** `mcnemar_test()` returns the exact two-sided binomial p-value (`scipy.stats.binomtest(n10, n, 0.5).pvalue`) alongside Edwards' continuity-corrected $\chi^2_{\text{cc}}$. Note that `mcnemar_test()` rounds `p_value` to 4 decimal places (`round(p_value, 4)`), so extreme p-values like $9.54 \times 10^{-7}$ (`llm_with_context_vs_hybrid` on `pre`) appear as `0.0` in raw JSON output and should be reported as $p < 0.0001$.
3. **Zero-Discordant & Sparse-Cell Handling:**
   - **Zero discordant pairs ($n_{01}=0, n_{10}=0$):** `mcnemar_test()` short-circuits cleanly and returns `statistic = 0.0`, `p_value = 1.0` (no division-by-zero).
   - **Empty paired vector ($N=0$):** Returns `statistic = None`, `p_value = None`, `n_paired = 0`.
   - **One-sided zero discordant cell ($n_{01}=0$ or $n_{10}=0$):** Observed in `LLM-with-context vs Hybrid` on `pre` ($n_{01}=0, n_{10}=21$) and `LLM-only vs Hybrid` on `pre` ($n_{01}=0, n_{10}=19$). Exact binomial testing handles these without asymptotic failure; asymptotic $\chi^2$ is noted only as a companion statistic.
   - **Small discordant counts ($n < 10$):** Observed in `overlap` ($n=4$ to $12$) and `LLM-only vs LLM-with-context` on `multi` ($n=9$). Exact binomial p-values remain valid here.
4. **Raw vs. Multiplicity-Adjusted P-Values (Critical Watchout):**
   - `phase10_common_evaluation_report.md` and `phase10_publication_tables.md` report **raw (unadjusted)** p-values.
   - **Key impact on `LLM-only vs LLM-with-context` (`multi`):** Raw $p = 0.0391$ ($n_{01}=8, n_{10}=1$) is significant at unadjusted $\alpha = 0.05$, **but does not survive multiple-comparison correction** ($p_{\text{Holm}} = 0.4297$, $p_{\text{BH-FDR}} = 0.1172$ across the 15 planned tests; $p_{\text{Holm}} = 0.4688$, $p_{\text{BH}} = 0.1004$ across all 18 tests). Claiming context augmentation helps multi-test detection relies on unadjusted per-category testing and the paired Macro-F1 bootstrap ($\Delta = +0.0533$, 95% CI $[+0.0125, +0.1027]$, $p = 0.0218$).
   - **Robust findings surviving Holm-Bonferroni ($\alpha = 0.05$):** `Rule-only vs Hybrid` on `pre` ($p_{\text{raw}} = 0.0001$, $p_{\text{Holm}} = 0.0016$) and `LLM-with-context vs Hybrid` on `pre` ($p_{\text{raw}} < 0.0001$, $p_{\text{Holm}} < 0.0001$) — both reflecting `Hybrid`'s significantly higher false-positive rate (32 FPs vs. 1 FP in `Rule-only` and 11 FPs in `LLM-with-context`).
   - **Accuracy vs. F1 on `overlap`:** On `overlap`, `Rule-only vs Hybrid` ($n_{01}=1, n_{10}=11$, $p_{\text{raw}} = 0.0063$, $p_{\text{BH}} = 0.0238$) and `LLM-with-context vs Hybrid` ($n_{01}=1, n_{10}=11$, $p_{\text{raw}} = 0.0063$, $p_{\text{BH}} = 0.0238$) show `Hybrid` has lower per-notebook *accuracy* (44/62 vs 54/62) due to 15 FPs on an imbalanced class (only 4/62 positives), even though `Hybrid` is the only architecture with non-zero recall/F1 on `overlap` (1 TP, $F_1 = 0.1000$).

## 4. Clean Summary of Statistical Results

- **Best Overall Architecture (Macro-F1):** `LLM-with-context` ($0.4944$) > `LLM-only` ($0.4411$) > `Hybrid` ($0.4174$) > `Rule-only` ($0.3757$).
- **Rule-only vs LLM-only:** No statistically significant accuracy difference in any category ($p_{\text{raw}} \ge 0.3269$); `Rule-only` has higher precision (`pre` 0.9000, `multi` 0.8333) while `LLM-only` has much higher recall (`pre` 1.0000, `multi` 0.8824).
- **Rule-only vs LLM-with-context:** No statistically significant accuracy difference ($p_{\text{raw}} \ge 0.6291$) despite Macro-F1 $+0.1187$ (bootstrap 95% CI $[-0.0043, +0.2523]$, $p = 0.0722$), because higher TP gains in `LLM-with-context` are offset in accuracy by higher FP counts.
- **Rule-only vs Hybrid:** `Rule-only` has significantly higher accuracy on `pre` ($p_{\text{Holm}} = 0.0016$) and `overlap` ($p_{\text{raw}} = 0.0063$, $p_{\text{BH}} = 0.0238$) due to `Hybrid`'s aggressive FP rate (32 FP on `pre`, 15 FP on `overlap`).
- **LLM-only vs LLM-with-context:** `LLM-with-context` improves `multi` accuracy ($n_{01}=8, n_{10}=1$, $p_{\text{raw}} = 0.0391$) and overall Macro-F1 ($\Delta = +0.0533$, bootstrap $p = 0.0218$), though the single-category McNemar result does not survive multiplicity correction ($p_{\text{Holm}} = 0.4297$).
- **LLM-with-context vs Hybrid:** `LLM-with-context` strongly outperforms `Hybrid` in accuracy on `pre` ($n_{01}=0, n_{10}=21$, $p_{\text{Holm}} < 0.0001$) and `overlap` ($n_{01}=1, n_{10}=11$, $p_{\text{BH}} = 0.0238$).
