# Phase 10 — Common Scored Population & Statistical Evaluation Report (Reconciled Copy)

> **Audit Reconciliation Notice:** Reconciled against `origin/main` (`d150607`) on 2026-12-01. Fixed §3A/§3B statistical notes (to include `llm_with_context vs hybrid` on `overlap` and `llm_only vs hybrid`), removed stale local Windows path links, and replaced the 11 erroneous notebook IDs in §5 with the exact 62 IDs from `eval/phase10_common_evaluation.json`.

**Authoritative Machine-Readable Deliverable:** `eval/phase10_common_evaluation.json`

---

## 1. Population & Exclusion Reconciliation

### A. Manifest vs. Common Intersection Definition
- **Total Yang Corpus Ground Truth Rows:** 100 notebooks
- **Pre-Benchmark Curation Exclusions:** 14 notebooks (13 AST syntax errors + 1 oversized file `2021-09-02/nb_1449.py` > 28,000 chars)
- **Frozen Eligible Manifest Population:** **86 notebooks** (`eval/phase9_manifest.json`)
- **Common Scored Notebook Intersection ($N$):** **62 notebooks**
- **Excluded from Common Intersection:** **24 notebooks**

### B. Exclusion Rule & Zero-Denominator Policy
1. **Strict Scoring Rule:** A notebook is validly scored for an architecture if and only if all required runs (1 for `rule_only`, 3 for LLM conditions) succeed (`status == "success"`). Any notebook with one or more `deferred_oversized` runs is excluded from scoring for that condition.
2. **Intersection Rule:** To enable valid head-to-head architectural comparisons without sample-selection bias, the primary evaluation is computed exclusively on the $N = 62$ notebooks validly scored by **all four architectures**.
3. **Zero-Denominator Definition:** If $\text{TP} + \text{FP} = 0$, Precision is defined as $0.0$. If $\text{TP} + \text{FN} = 0$, Recall is defined as $0.0$. If $\text{Precision} + \text{Recall} = 0$, F1 is defined as $0.0$.
4. **Macro-F1 Calculation:** Defined as the unweighted arithmetic mean of F1 scores across the three target leakage categories:
   $$\text{Macro-F1} = \frac{\text{F1}_{\text{pre}} + \text{F1}_{\text{overlap}} + \text{F1}_{\text{multi}}}{3}$$

---

## 2. Common-Population Performance Metrics ($N = 62$)

### A. Primary Architecture Comparison Table

| Architecture | Macro-F1 | Preprocessing (`pre`) | Data Overlap (`overlap`) | Multi-Test (`multi`) | Scored Notebooks ($N$) |
|---|---|---|---|---|:---:|
| **`rule_only`** | **0.3757** | P=0.9000, R=0.5625, **F1=0.6923** | P=0.0000, R=0.0000, **F1=0.0000** | P=0.8333, R=0.2941, **F1=0.4348** | 62 / 62 |
| **`llm_only`** | **0.4411** | P=0.5517, R=1.0000, **F1=0.7111** | P=0.0000, R=0.0000, **F1=0.0000** | P=0.4688, R=0.8824, **F1=0.6122** | 62 / 62 |
| **`llm_with_context`** | **0.4944** | P=0.5926, R=1.0000, **F1=0.7442** | P=0.0000, R=0.0000, **F1=0.0000** | P=0.5862, R=1.0000, **F1=0.7391** | 62 / 62 |
| **`hybrid`** | **0.4174** | P=0.3333, R=1.0000, **F1=0.5000** | P=0.0625, R=0.2500, **F1=0.1000** | P=0.5172, R=0.8824, **F1=0.6522** | 62 / 62 |

---

### B. Per-Category Confusion Matrices ($N = 62$)

Ground truth prevalence across the 62 notebooks:
- **`pre` (Preprocessing):** 16 Positive, 46 Negative
- **`overlap` (Data Overlap):** 4 Positive, 58 Negative
- **`multi` (Multi-Test):** 17 Positive, 45 Negative

#### Preprocessing Leakage (`pre`)
| Architecture | TP | FP | FN | TN | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| `rule_only` | 9 | 1 | 7 | 45 | **0.9000** | 0.5625 | 0.6923 |
| `llm_only` | 16 | 13 | 0 | 33 | 0.5517 | **1.0000** | 0.7111 |
| `llm_with_context` | 16 | 11 | 0 | 35 | 0.5926 | **1.0000** | **0.7442** |
| `hybrid` | 16 | 32 | 0 | 14 | 0.3333 | **1.0000** | 0.5000 |

#### Data Overlap Leakage (`overlap`)
| Architecture | TP | FP | FN | TN | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| `rule_only` | 0 | 4 | 4 | 54 | 0.0000 | 0.0000 | 0.0000 |
| `llm_only` | 0 | 6 | 4 | 52 | 0.0000 | 0.0000 | 0.0000 |
| `llm_with_context` | 0 | 4 | 4 | 54 | 0.0000 | 0.0000 | 0.0000 |
| `hybrid` | 1 | 15 | 3 | 43 | **0.0625** | **0.2500** | **0.1000** |

#### Multi-Test Leakage (`multi`)
| Architecture | TP | FP | FN | TN | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| `rule_only` | 5 | 1 | 12 | 44 | **0.8333** | 0.2941 | 0.4348 |
| `llm_only` | 15 | 17 | 2 | 28 | 0.4688 | 0.8824 | 0.6122 |
| `llm_with_context` | 17 | 12 | 0 | 33 | 0.5862 | **1.0000** | **0.7391** |
| `hybrid` | 15 | 14 | 2 | 31 | 0.5172 | 0.8824 | 0.6522 |

---

## 3. Statistical Testing ($N = 62$)

### A. Paired McNemar's Significance Tests (Category-Wise)
Exact two-sided binomial test on discordant pairs ($n_{01}$: A incorrect, B correct; $n_{10}$: A correct, B incorrect). Multiplicity-adjusted values from `eval/statistical_results.json`:

- **`llm_only` vs. `llm_with_context` on `multi`:**
  - $n_{01} = 8$, $n_{10} = 1$, Discordant = 9, $\chi^2_{\text{cc}} = 4.0000$, **$p_{\text{raw}} = 0.0391$** (does **not** survive multiplicity correction: $p_{\text{Holm,15}} = 0.4297$, $p_{\text{BH,15}} = 0.1172$).
- **`rule_only` vs. `hybrid` on `pre`:**
  - $n_{01} = 7$, $n_{10} = 31$, Discordant = 38, $\chi^2_{\text{cc}} = 13.9211$, **$p_{\text{raw}} = 0.0001$** ($p_{\text{Holm,15}} = 0.0016$, $p_{\text{BH,15}} = 0.0009$ — survives correction).
- **`rule_only` vs. `hybrid` on `overlap`:**
  - $n_{01} = 1$, $n_{10} = 11$, Discordant = 12, $\chi^2_{\text{cc}} = 6.7500$, **$p_{\text{raw}} = 0.0063$** ($p_{\text{Holm,15}} = 0.0825$, $p_{\text{BH,15}} = 0.0238$).
- **`llm_with_context` vs. `hybrid` on `pre`:**
  - $n_{01} = 0$, $n_{10} = 21$, Discordant = 21, $\chi^2_{\text{cc}} = 19.0476$, **$p_{\text{raw}} < 0.0001$** ($9.54 \times 10^{-7}$; $p_{\text{Holm,15}} = 0.0000$, $p_{\text{BH,15}} = 0.0000$ — survives correction).
- **`llm_with_context` vs. `hybrid` on `overlap`:**
  - $n_{01} = 1$, $n_{10} = 11$, Discordant = 12, $\chi^2_{\text{cc}} = 6.7500$, **$p_{\text{raw}} = 0.0063$** ($p_{\text{Holm,15}} = 0.0825$, $p_{\text{BH,15}} = 0.0238$).
- **`llm_only` vs. `hybrid` (18-test family):**
  - `pre`: $n_{01} = 0$, $n_{10} = 19$, $\chi^2_{\text{cc}} = 17.0526$, **$p_{\text{raw}} < 0.0001$** ($3.81 \times 10^{-6}$; $p_{\text{Holm,18}} = 0.0001$).
  - `overlap`: $n_{01} = 1$, $n_{10} = 9$, $\chi^2_{\text{cc}} = 4.9000$, $p_{\text{raw}} = 0.0215$ ($p_{\text{Holm,18}} = 0.2793$).
- **All other 11 paired category comparisons:** $p_{\text{raw}} > 0.05$.

### B. Paired Bootstrap on Macro-F1 Difference ($B = 5,000$ Resamples)
- **`llm_with_context` minus `llm_only`:** $\Delta = +0.0533$ (95% CI: $[+0.0125, +0.1027]$, $p = 0.0218$ *)
- **`llm_with_context` minus `rule_only`:** $\Delta = +0.1187$ (95% CI: $[-0.0043, +0.2523]$, $p = 0.0722$ n.s.)
- **`llm_with_context` minus `hybrid`:** $\Delta = +0.0770$ (95% CI: $[-0.0135, +0.1541]$, $p = 0.0726$ n.s.)
- **`llm_only` minus `rule_only`:** $\Delta = +0.0654$ (95% CI: $[-0.0585, +0.2024]$, $p = 0.3232$ n.s.)
- **`hybrid` minus `rule_only`:** $\Delta = +0.0417$ (95% CI: $[-0.1063, +0.1975]$, $p = 0.5902$ n.s.)
- **`hybrid` minus `llm_only`:** $\Delta = -0.0237$ (95% CI: $[-0.0967, +0.0547]$, $p = 0.5708$ n.s.)

---

## 4. Breakdown of the 24 Excluded Notebooks

*(Unchanged — verified 24 notebooks in `eval/phase10_common_evaluation.json` `population.excluded_notebook_details`.)*

---

## 5. Complete Roster of the 62 Common Notebook IDs (Verified from `eval/phase10_common_evaluation.json`)

```text
 1. GitHub-data/notebooks/2021-09-01/nb_1334.py
 2. GitHub-data/notebooks/2021-09-01/nb_604.py
 3. GitHub-data/notebooks/2021-09-02/nb_2442.py
 4. GitHub-data/notebooks/2021-09-02/nb_3065.py
 5. GitHub-data/notebooks/2021-09-03/nb_2630.py
 6. GitHub-data/notebooks/2021-09-04/nb_1087.py
 7. GitHub-data/notebooks/2021-09-04/nb_1743.py
 8. GitHub-data/notebooks/2021-09-05/nb_1244.py
 9. GitHub-data/notebooks/2021-09-05/nb_1630.py
10. GitHub-data/notebooks/2021-09-05/nb_1633.py
11. GitHub-data/notebooks/2021-09-05/nb_2816.py
12. GitHub-data/notebooks/2021-09-05/nb_773.py
13. GitHub-data/notebooks/2021-09-06/nb_1417.py
14. GitHub-data/notebooks/2021-09-06/nb_1824.py
15. GitHub-data/notebooks/2021-09-07/nb_2921.py
16. GitHub-data/notebooks/2021-09-07/nb_4061.py
17. GitHub-data/notebooks/2021-09-07/nb_949.py
18. GitHub-data/notebooks/2021-09-08/nb_1761.py
19. GitHub-data/notebooks/2021-09-08/nb_678.py
20. GitHub-data/notebooks/2021-09-09/nb_1731.py
21. GitHub-data/notebooks/2021-09-09/nb_2544.py
22. GitHub-data/notebooks/2021-09-09/nb_334.py
23. GitHub-data/notebooks/2021-09-09/nb_498.py
24. GitHub-data/notebooks/2021-09-10/nb_1176.py
25. GitHub-data/notebooks/2021-09-10/nb_2760.py
26. GitHub-data/notebooks/2021-09-10/nb_322.py
27. GitHub-data/notebooks/2021-09-10/nb_627.py
28. GitHub-data/notebooks/2021-09-11/nb_1548.py
29. GitHub-data/notebooks/2021-09-12/nb_125.py
30. GitHub-data/notebooks/2021-09-12/nb_1942.py
31. GitHub-data/notebooks/2021-09-12/nb_606.py
32. GitHub-data/notebooks/2021-09-13/nb_3144.py
33. GitHub-data/notebooks/2021-09-13/nb_606.py
34. GitHub-data/notebooks/2021-09-13/nb_959.py
35. GitHub-data/notebooks/2021-09-14/nb_100.py
36. GitHub-data/notebooks/2021-09-14/nb_65.py
37. GitHub-data/notebooks/2021-09-15/nb_3436.py
38. GitHub-data/notebooks/2021-09-16/nb_318.py
39. GitHub-data/notebooks/2021-09-17/nb_1585.py
40. GitHub-data/notebooks/2021-09-17/nb_1782.py
41. GitHub-data/notebooks/2021-09-18/nb_1959.py
42. GitHub-data/notebooks/2021-09-18/nb_278.py
43. GitHub-data/notebooks/2021-09-19/nb_1670.py
44. GitHub-data/notebooks/2021-09-20/nb_1743.py
45. GitHub-data/notebooks/2021-09-20/nb_296.py
46. GitHub-data/notebooks/2021-09-21/nb_2660.py
47. GitHub-data/notebooks/2021-09-21/nb_2685.py
48. GitHub-data/notebooks/2021-09-22/nb_463.py
49. GitHub-data/notebooks/2021-09-23/nb_2646.py
50. GitHub-data/notebooks/2021-09-23/nb_524.py
51. GitHub-data/notebooks/2021-09-24/nb_2053.py
52. GitHub-data/notebooks/2021-09-24/nb_2439.py
53. GitHub-data/notebooks/2021-09-24/nb_2945.py
54. GitHub-data/notebooks/2021-09-25/nb_1162.py
55. GitHub-data/notebooks/2021-09-25/nb_2421.py
56. GitHub-data/notebooks/2021-09-26/nb_1094.py
57. GitHub-data/notebooks/2021-09-27/nb_1060.py
58. GitHub-data/notebooks/2021-09-27/nb_4381.py
59. GitHub-data/notebooks/2021-09-28/nb_1940.py
60. GitHub-data/notebooks/2021-09-29/nb_1504.py
61. GitHub-data/notebooks/2021-09-30/nb_3336.py
62. GitHub-data/notebooks/2021-09-30/nb_3594.py
```
