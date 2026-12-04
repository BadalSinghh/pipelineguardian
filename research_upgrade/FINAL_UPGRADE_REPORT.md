# Research Strengthening & Paper-Readiness Final Report

- **Baseline Preserved:** `main` (`0171fdb`), `eval/phase10_*`, `eval/yang_corpus/ground_truth/*`, `paper/` untouched.
- **API Calls Consumed:** **0** (zero Groq/external calls).
- **Reproducibility:** All 5 offline scripts re-executed cleanly in `.\venv\Scripts\python.exe` with identical outputs.

## Summary of New Verified Results
1. **Ground-Truth Sensitivity ($N = 44$ labeled-only common subset, excluding 18 `model=N*` blank rows):**
   - `llm_with_context`: **0.5302** (`N=62`: 0.4944) | `llm_only`: **0.4889** (`N=62`: 0.4411) | `hybrid`: **0.4781** (`N=62`: 0.4174) | `rule_only`: **0.3757** (`N=62`: 0.3757). Ranking unchanged.
2. **Post-Hoc Hybrid-Filtered (Exploratory, $N = 62$):**
   - Macro-$F_1$ = **0.4815** ($\Delta = +0.0641$ over original `hybrid` `0.4174`).
3. **Statistical Strengthening ($N = 62$):**
   - **Holm-Bonferroni (6 bootstrap contrasts):** `llm_with_context - llm_only` ($\Delta = +0.0533$, $p_{\text{raw}} = 0.0218$) adjusts to **$p_{\text{Holm,6}} = 0.1308$** (not significant after Holm-6). All 6 contrasts have $p_{\text{Holm,6}} \ge 0.1308$.
   - **Micro-F1:** `llm_with_context` **0.6804**, `llm_only` **0.5962**, `hybrid` **0.4923**, `rule_only` **0.4912**.
   - **95% Clopper-Pearson CIs:** Computed for all 4 conditions × 3 categories in `research_upgrade/statistics/clopper_pearson_cis.csv`.
4. **Yang Baseline (`analysis-result.csv`, $N = 62$):**
   - 62/62 covered; 0 positives predicted (`Macro-F1 = 0.0000`).
5. **Annotation & Telemetry:**
   - Blind 20-notebook templates ready (`research_upgrade/annotation/`); Cohen's $\kappa$ pending human labels.
   - Telemetry wrapper & 40-call $K=1$ proposal ready (`research_upgrade/telemetry/`); awaiting approval.
