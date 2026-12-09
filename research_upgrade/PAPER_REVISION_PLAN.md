# Paper Revision Plan (`paper/main.tex`)

1. **Claims Remaining Unchanged:**
   - Primary $N=62$ common-population metrics (`rule_only` 0.3757, `llm_only` 0.4411, `llm_with_context` 0.4944, `hybrid` 0.4174), confusion matrices, and McNemar Holm/BH results.
   - `qwen/qwen3.8-27b` (Groq, `temp=0`, `max_tokens=1500`), 7,000 ITPM / 1,000 OTPM rate-limit distinction, and unlogged token telemetry disclosure.
2. **Claims Requiring Qualification (Critical):**
   - **Bootstrap Significance:** State explicitly that `llm_with_context - llm_only` ($\Delta = +0.0533$, $p_{\text{raw}} = 0.0218$) **does not survive** Holm-Bonferroni correction across the 6 planned contrasts ($p_{\text{Holm,6}} = 0.1308$).
   - **Ground-Truth Blanks:** Report Phase 1 sensitivity analysis ($N=44$ labeled-only common subset: `llm_with_context` 0.5302 > `llm_only` 0.4889 > `hybrid` 0.4781 > `rule_only` 0.3757), confirming ranking robustness.
3. **New Results to Include (Clearly Labeled):**
   - **Micro-F1 ($N=62$):** `llm_with_context` 0.6804, `llm_only` 0.5962, `hybrid` 0.4923, `rule_only` 0.4912.
   - **95% Clopper-Pearson CIs** for per-category precision and recall.
   - **Post-hoc `hybrid_filtered` (labeled exploratory):** Macro-$F_1 = 0.4815$ ($+0.0641$ over original `hybrid`).
   - **Upstream Yang `analysis-result.csv` ($N=62$):** 0 positives / 0.0000 Macro-$F_1$ as recorded in the committed CSV.
4. **Unresolved Limitations (Must Remain Disclosed):**
   - Unlogged API token counts, unproven Hybrid behavioural reasoning, `UNFROZEN` `experiment_config.yaml`, 0-notebook real-world reproducibility corpus, and unexecuted Cohen's kappa.
5. **Tables/Figures to Update in Next Paper Pass:**
   - Update `tab4_statistical.tex` with `p_holm_6` and Micro-F1; add Clopper-Pearson CIs and Phase 1/Phase 3 summary rows.
