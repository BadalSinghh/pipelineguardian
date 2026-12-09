# Blind Inter-Annotator Agreement Protocol

1. **Sample:** 20 notebooks stratified from the $N=62$ common set (preserving positive/negative balance across `pre`, `overlap`, `multi`).
2. **Blinding:** System predictions, architecture names, and `ground-truth.csv` labels are hidden from both annotators.
3. **Independence:** Annotator 1 fills `annotator1_template.csv` and Annotator 2 fills `annotator2_template.csv` independently without discussion.
4. **Metrics:** Upon submission, compute per-category observed agreement ($P_o$), class prevalence, and Cohen's $\kappa$ ($\kappa = (P_o - P_e)/(1 - P_e)$).
5. **Adjudication:** Disagreements are logged separately after $\kappa$ is frozen; original individual labels are preserved.
