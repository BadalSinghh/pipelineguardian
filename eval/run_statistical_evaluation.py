"""
Offline statistical evaluation for PipelineGuardian Phase 10 (Teammate 2).

Reads the frozen common-population dataset (eval/phase10_common_evaluation.json,
N = 62), invokes eval.yang_eval.compare_architectures(), verifies full 2x2
contingency tables, raw vs. multiplicity-adjusted p-values (Holm-Bonferroni and
Benjamini-Hochberg FDR), zero-discordant edge-case handling, and reconciles
against the stored pairwise_mcnemar_tests block.

Writes:
  - eval/statistical_results.json
  - eval/statistical_results_report.md
"""

from __future__ import annotations

import json
from pathlib import Path
from scipy.stats import binomtest

from eval.yang_eval import compare_architectures, mcnemar_test

ROOT = Path(__file__).resolve().parent.parent
COMMON_EVAL_PATH = ROOT / "eval" / "phase10_common_evaluation.json"
OUT_JSON_PATH = ROOT / "eval" / "statistical_results.json"
OUT_MD_PATH = ROOT / "eval" / "statistical_results_report.md"

REQUESTED_PAIRS = [
    ("rule_only", "llm_only"),
    ("rule_only", "llm_with_context"),
    ("rule_only", "hybrid"),
    ("llm_only", "llm_with_context"),
    ("llm_with_context", "hybrid"),
]

ALL_PAIRS = REQUESTED_PAIRS + [("llm_only", "hybrid")]
CATEGORIES = ("pre", "overlap", "multi")
CATEGORY_LABELS = {
    "pre": "Preprocessing",
    "overlap": "Data Overlap",
    "multi": "Multi-Test",
}
ARCH_LABELS = {
    "rule_only": "Rule-only",
    "llm_only": "LLM-only",
    "llm_with_context": "LLM-with-context",
    "hybrid": "Hybrid",
}


def adjust_holm(pvals: list[float]) -> list[float]:
    """Holm-Bonferroni step-down FWER adjusted p-values."""
    m = len(pvals)
    order = sorted(range(m), key=lambda i: pvals[i])
    adjusted = [0.0] * m
    running_max = 0.0
    for rank, idx in enumerate(order):
        val = min(1.0, pvals[idx] * (m - rank))
        running_max = max(running_max, val)
        adjusted[idx] = running_max
    return adjusted


def adjust_bh(pvals: list[float]) -> list[float]:
    """Benjamini-Hochberg step-up FDR adjusted p-values."""
    m = len(pvals)
    order = sorted(range(m), key=lambda i: pvals[i], reverse=True)
    adjusted = [0.0] * m
    running_min = 1.0
    for rev_rank, idx in enumerate(order):
        rank = m - rev_rank
        val = min(1.0, pvals[idx] * m / rank)
        running_min = min(running_min, val)
        adjusted[idx] = running_min
    return adjusted


def build_results_by_condition(preds_common: dict) -> dict[str, dict]:
    """Convert predictions_common_N62 into score_condition()-shaped dicts."""
    results_by_condition: dict[str, dict] = {}
    for cond, nb_map in preds_common.items():
        per_notebook = []
        for nb_id in sorted(nb_map.keys()):
            vals = nb_map[nb_id]
            per_notebook.append({
                "nb_id": nb_id,
                "pre_pred": bool(vals["pre"]),
                "overlap_pred": bool(vals["overlap"]),
                "multi_pred": bool(vals["multi"]),
            })
        results_by_condition[cond] = {"per_notebook": per_notebook}
    return results_by_condition


def compute_contingency(
    preds_a: list[bool], preds_b: list[bool], gt_vec: list[bool]
) -> dict:
    """Compute full 2x2 paired correctness contingency table and exact binomial p."""
    a_correct = [p == g for p, g in zip(preds_a, gt_vec)]
    b_correct = [p == g for p, g in zip(preds_b, gt_vec)]
    n00 = sum(1 for a, b in zip(a_correct, b_correct) if not a and not b)
    n01 = sum(1 for a, b in zip(a_correct, b_correct) if not a and b)
    n10 = sum(1 for a, b in zip(a_correct, b_correct) if a and not b)
    n11 = sum(1 for a, b in zip(a_correct, b_correct) if a and b)
    n_disc = n01 + n10

    if n_disc == 0:
        chi2 = 0.0
        p_exact = 1.0
    else:
        chi2 = (
            (abs(n10 - n01) - 1) ** 2 / n_disc
            if abs(n10 - n01) >= 1
            else 0.0
        )
        p_exact = float(binomtest(n10, n_disc, 0.5).pvalue)

    return {
        "n00": n00,
        "n01": n01,
        "n10": n10,
        "n11": n11,
        "n_discordant": n_disc,
        "n_paired": len(gt_vec),
        "chi2_cc": round(chi2, 4),
        "p_value_exact_unrounded": p_exact,
        "p_value_exact_4dp": round(p_exact, 4),
    }


def verify_zero_discordant_handling() -> dict:
    """Verify mcnemar_test() edge-case handling on zero-discordant and empty inputs."""
    identical_case = mcnemar_test([True, False, True], [True, False, True], [True, True, False])
    empty_case = mcnemar_test([], [], [])
    one_sided_case = mcnemar_test([False, False, False], [True, True, True], [True, True, True])
    return {
        "zero_discordant_identical": identical_case,
        "empty_paired_input": empty_case,
        "one_sided_zero_cell": one_sided_case,
    }


def format_p(p: float) -> str:
    if p < 0.0001:
        return f"< 0.0001 ({p:.2e})"
    return f"{p:.4f}"


def main() -> None:
    common = json.loads(COMMON_EVAL_PATH.read_text(encoding="utf-8"))
    preds_common = common["predictions_common_N62"]
    gt_common = common["ground_truth_common_N62"]
    stored_mcnemar = common.get("pairwise_mcnemar_tests", {})
    bootstrap = common.get("pairwise_bootstrap_macro_f1", {})
    common_nbs = sorted(gt_common.keys())

    # 1. Invoke eval.yang_eval.compare_architectures()
    results_by_condition = build_results_by_condition(preds_common)
    # Order keys so pair keys match expected direction
    ordered_results = {
        k: results_by_condition[k]
        for k in ("rule_only", "llm_only", "llm_with_context", "hybrid")
    }
    raw_compare = compare_architectures(ordered_results, gt_common)

    # 2. Verify contingency tables, exact p-values, and reconciliation
    rows = []
    reconciliation_mismatches = []
    for cond_a, cond_b in ALL_PAIRS:
        pair_key = f"{cond_a}_vs_{cond_b}"
        is_requested = (cond_a, cond_b) in REQUESTED_PAIRS
        for col in CATEGORIES:
            preds_a = [bool(preds_common[cond_a][nb][col]) for nb in common_nbs]
            preds_b = [bool(preds_common[cond_b][nb][col]) for nb in common_nbs]
            gt_vec = [bool(gt_common[nb][col]) for nb in common_nbs]

            cont = compute_contingency(preds_a, preds_b, gt_vec)
            ca_res = raw_compare[pair_key][col]
            stored_res = stored_mcnemar.get(pair_key, {}).get(col, {})

            # Verify compare_architectures() matches computed contingency + p-value
            if (
                ca_res["n01"] != cont["n01"]
                or ca_res["n10"] != cont["n10"]
                or ca_res["n_paired"] != cont["n_paired"]
                or ca_res["statistic"] != cont["chi2_cc"]
                or ca_res["p_value"] != cont["p_value_exact_4dp"]
            ):
                reconciliation_mismatches.append(
                    f"compare_architectures mismatch at {pair_key}.{col}"
                )

            # Verify stored phase10_common_evaluation.json matches compare_architectures()
            if stored_res:
                if (
                    stored_res["n01"] != ca_res["n01"]
                    or stored_res["n10"] != ca_res["n10"]
                    or stored_res["statistic"] != ca_res["statistic"]
                    or stored_res["p_value"] != ca_res["p_value"]
                    or stored_res["contingency"]["n00"] != cont["n00"]
                    or stored_res["contingency"]["n11"] != cont["n11"]
                ):
                    reconciliation_mismatches.append(
                        f"stored phase10 mismatch at {pair_key}.{col}"
                    )

            rows.append({
                "pair": pair_key,
                "cond_a": cond_a,
                "cond_b": cond_b,
                "requested_pair": is_requested,
                "category": col,
                **cont,
                "compare_architectures_output": ca_res,
            })

    # 3. Multiple-comparison adjustments (15 planned tests and 18 total tests)
    planned_indices = [i for i, r in enumerate(rows) if r["requested_pair"]]
    planned_p = [rows[i]["p_value_exact_unrounded"] for i in planned_indices]
    holm15 = adjust_holm(planned_p)
    bh15 = adjust_bh(planned_p)
    for idx, h_val, bh_val in zip(planned_indices, holm15, bh15):
        rows[idx]["p_holm_15"] = round(h_val, 4)
        rows[idx]["p_bh_fdr_15"] = round(bh_val, 4)
        rows[idx]["sig_raw_0_05"] = rows[idx]["p_value_exact_unrounded"] < 0.05
        rows[idx]["sig_holm_15_0_05"] = h_val < 0.05
        rows[idx]["sig_bh_15_0_05"] = bh_val < 0.05

    all_p = [r["p_value_exact_unrounded"] for r in rows]
    holm18 = adjust_holm(all_p)
    bh18 = adjust_bh(all_p)
    for i, r in enumerate(rows):
        r["p_holm_18"] = round(holm18[i], 4)
        r["p_bh_fdr_18"] = round(bh18[i], 4)
        r["sig_raw_0_05"] = r["p_value_exact_unrounded"] < 0.05
        r["sig_holm_18_0_05"] = holm18[i] < 0.05
        r["sig_bh_18_0_05"] = bh18[i] < 0.05

    edge_checks = verify_zero_discordant_handling()

    output = {
        "source_artifact": "eval/phase10_common_evaluation.json",
        "population": {
            "manifest_eligible_total": common["population"]["manifest_eligible_total"],
            "common_scored_count_N": common["population"]["common_scored_count_N"],
            "excluded_from_common_count": common["population"]["excluded_from_common_count"],
            "exclusion_note": (
                "24 of 86 eligible notebooks excluded from common intersection due to "
                "token/length-driven deferrals (non-random sample)."
            ),
        },
        "reconciliation": {
            "matches_phase10_common_evaluation": len(reconciliation_mismatches) == 0,
            "mismatches": reconciliation_mismatches,
        },
        "edge_case_verification": edge_checks,
        "compare_architectures_raw": raw_compare,
        "comparisons": rows,
        "pairwise_bootstrap_macro_f1": bootstrap,
    }
    OUT_JSON_PATH.write_text(json.dumps(output, indent=2), encoding="utf-8")

    # 4. Write clean Markdown report
    lines = [
        "# Statistical Evaluation Report (Phase 10 Common Set, N = 62)\n",
        "**Source Artifact:** [`eval/phase10_common_evaluation.json`](file:///d:/pipelineguardian/eval/phase10_common_evaluation.json)  ",
        "**Verified Using:** `eval.yang_eval.compare_architectures()` and `eval.yang_eval.mcnemar_test()`  ",
        "**Reconciliation Status:** "
        + ("Exact match across all 18 pairwise category tests (0 mismatches)"
           if not reconciliation_mismatches else f"Mismatches: {reconciliation_mismatches}"),
        "",
        "## 1. Population & Telemetry Caveats",
        f"- **Eligible Manifest:** {common['population']['manifest_eligible_total']} notebooks (from 100 Yang corpus rows; 14 pre-benchmark exclusions).",
        f"- **Common Scored Intersection:** $N = {common['population']['common_scored_count_N']}$ notebooks validly scored across all four architectures.",
        f"- **Excluded Notebooks:** {common['population']['excluded_from_common_count']} notebooks deferred due to length/token-driven limits (Groq 7,000 ITPM preflight cap or 1,000 OTPM 429). **This is a non-random length-biased exclusion**, so results apply strictly to the $N=62$ common subset.",
        "- **Telemetry Note:** Actual API token counts were not logged in `eval/phase10_llm_call_log.jsonl` (only preflight character/token estimates exist for deferred items).",
        "",
        "## 2. Paired McNemar Comparisons (5 Required Pairs, 15 Tests)",
        "",
        "Each table cell compares per-notebook correctness (`prediction == ground_truth`) on the $N = 62$ common set:",
        "- $n_{00}$: both wrong, $n_{01}$: A wrong / B right, $n_{10}$: A right / B wrong, $n_{11}$: both right ($n_{00}+n_{01}+n_{10}+n_{11}=62$).",
        "- $\\chi^2_{\\text{cc}}$: Edwards continuity-corrected statistic $(|n_{10}-n_{01}|-1)^2 / (n_{01}+n_{10})$.",
        "- $p_{\\text{raw}}$: exact two-sided binomial test on discordant pairs ($n_{01}+n_{10}$).",
        "- $p_{\\text{Holm}}$ / $p_{\\text{BH}}$: Holm-Bonferroni (FWER) and Benjamini-Hochberg (FDR) adjusted across the 15 planned comparisons.",
        "",
        "| Comparison (A vs B) | Category | $n_{00}$ | $n_{01}$ | $n_{10}$ | $n_{11}$ | Disc. ($n$) | $\\chi^2_{\\text{cc}}$ | $p_{\\text{raw}}$ | $p_{\\text{Holm}}$ (15) | $p_{\\text{BH}}$ (15) |",
        "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]

    for r in rows:
        if not r["requested_pair"]:
            continue
        pair_label = f"{ARCH_LABELS[r['cond_a']]} vs {ARCH_LABELS[r['cond_b']]}"
        cat_label = CATEGORY_LABELS[r["category"]]
        lines.append(
            f"| {pair_label} | {cat_label} | {r['n00']} | {r['n01']} | {r['n10']} | {r['n11']} "
            f"| {r['n_discordant']} | {r['chi2_cc']:.4f} | {format_p(r['p_value_exact_unrounded'])} "
            f"| {r['p_holm_15']:.4f} | {r['p_bh_fdr_15']:.4f} |"
        )

    lines.extend([
        "",
        "### Additional Pair Returned by `compare_architectures()` (`LLM-only vs Hybrid`)",
        "",
        "| Comparison (A vs B) | Category | $n_{00}$ | $n_{01}$ | $n_{10}$ | $n_{11}$ | Disc. ($n$) | $\\chi^2_{\\text{cc}}$ | $p_{\\text{raw}}$ | $p_{\\text{Holm}}$ (18) | $p_{\\text{BH}}$ (18) |",
        "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ])
    for r in rows:
        if r["requested_pair"]:
            continue
        pair_label = f"{ARCH_LABELS[r['cond_a']]} vs {ARCH_LABELS[r['cond_b']]}"
        cat_label = CATEGORY_LABELS[r["category"]]
        lines.append(
            f"| {pair_label} | {cat_label} | {r['n00']} | {r['n01']} | {r['n10']} | {r['n11']} "
            f"| {r['n_discordant']} | {r['chi2_cc']:.4f} | {format_p(r['p_value_exact_unrounded'])} "
            f"| {r['p_holm_18']:.4f} | {r['p_bh_fdr_18']:.4f} |"
        )

    lines.extend([
        "",
        "## 3. Verification of Statistical Details & Edge Cases",
        "",
        "1. **Contingency Tables & Sample Alignment:** Every comparison sums cleanly to $n_{00} + n_{01} + n_{10} + n_{11} = 62$ with identical sorted `nb_id` alignment across all 4 conditions.",
        "2. **Exact Binomial vs. Continuity-Corrected $\\chi^2$:** `mcnemar_test()` returns the exact two-sided binomial p-value (`scipy.stats.binomtest(n10, n, 0.5).pvalue`) alongside Edwards' continuity-corrected $\\chi^2_{\\text{cc}}$. Note that `mcnemar_test()` rounds `p_value` to 4 decimal places (`round(p_value, 4)`), so extreme p-values like $9.54 \\times 10^{-7}$ (`llm_with_context_vs_hybrid` on `pre`) appear as `0.0` in raw JSON output and should be reported as $p < 0.0001$.",
        "3. **Zero-Discordant & Sparse-Cell Handling:**",
        f"   - **Zero discordant pairs ($n_{{01}}=0, n_{{10}}=0$):** `mcnemar_test()` short-circuits cleanly and returns `statistic = {edge_checks['zero_discordant_identical']['statistic']}`, `p_value = {edge_checks['zero_discordant_identical']['p_value']}` (no division-by-zero).",
        f"   - **Empty paired vector ($N=0$):** Returns `statistic = None`, `p_value = None`, `n_paired = 0`.",
        "   - **One-sided zero discordant cell ($n_{01}=0$ or $n_{10}=0$):** Observed in `LLM-with-context vs Hybrid` on `pre` ($n_{01}=0, n_{10}=21$) and `LLM-only vs Hybrid` on `pre` ($n_{01}=0, n_{10}=19$). Exact binomial testing handles these without asymptotic failure; asymptotic $\\chi^2$ is noted only as a companion statistic.",
        "   - **Small discordant counts ($n < 10$):** Observed in `overlap` ($n=4$ to $12$) and `LLM-only vs LLM-with-context` on `multi` ($n=9$). Exact binomial p-values remain valid here.",
        "4. **Raw vs. Multiplicity-Adjusted P-Values (Critical Watchout):**",
        "   - `phase10_common_evaluation_report.md` and `phase10_publication_tables.md` report **raw (unadjusted)** p-values.",
        "   - **Key impact on `LLM-only vs LLM-with-context` (`multi`):** Raw $p = 0.0391$ ($n_{01}=8, n_{10}=1$) is significant at unadjusted $\\alpha = 0.05$, **but does not survive multiple-comparison correction** ($p_{\\text{Holm}} = 0.4297$, $p_{\\text{BH-FDR}} = 0.1172$ across the 15 planned tests; $p_{\\text{Holm}} = 0.4688$, $p_{\\text{BH}} = 0.1004$ across all 18 tests). Claiming context augmentation helps multi-test detection relies on unadjusted per-category testing and the paired Macro-F1 bootstrap ($\\Delta = +0.0533$, 95% CI $[+0.0125, +0.1027]$, $p = 0.0218$).",
        "   - **Robust findings surviving Holm-Bonferroni ($\\alpha = 0.05$):** `Rule-only vs Hybrid` on `pre` ($p_{\\text{raw}} = 0.0001$, $p_{\\text{Holm}} = 0.0016$) and `LLM-with-context vs Hybrid` on `pre` ($p_{\\text{raw}} < 0.0001$, $p_{\\text{Holm}} < 0.0001$) — both reflecting `Hybrid`'s significantly higher false-positive rate (32 FPs vs. 1 FP in `Rule-only` and 11 FPs in `LLM-with-context`).",
        "   - **Accuracy vs. F1 on `overlap`:** On `overlap`, `Rule-only vs Hybrid` ($n_{01}=1, n_{10}=11$, $p_{\\text{raw}} = 0.0063$, $p_{\\text{BH}} = 0.0238$) and `LLM-with-context vs Hybrid` ($n_{01}=1, n_{10}=11$, $p_{\\text{raw}} = 0.0063$, $p_{\\text{BH}} = 0.0238$) show `Hybrid` has lower per-notebook *accuracy* (44/62 vs 54/62) due to 15 FPs on an imbalanced class (only 4/62 positives), even though `Hybrid` is the only architecture with non-zero recall/F1 on `overlap` (1 TP, $F_1 = 0.1000$).",
        "",
        "## 4. Clean Summary of Statistical Results",
        "",
        "- **Best Overall Architecture (Macro-F1):** `LLM-with-context` ($0.4944$) > `LLM-only` ($0.4411$) > `Hybrid` ($0.4174$) > `Rule-only` ($0.3757$).",
        "- **Rule-only vs LLM-only:** No statistically significant accuracy difference in any category ($p_{\\text{raw}} \\ge 0.3269$); `Rule-only` has higher precision (`pre` 0.9000, `multi` 0.8333) while `LLM-only` has much higher recall (`pre` 1.0000, `multi` 0.8824).",
        "- **Rule-only vs LLM-with-context:** No statistically significant accuracy difference ($p_{\\text{raw}} \\ge 0.6291$) despite Macro-F1 $+0.1187$ (bootstrap 95% CI $[-0.0043, +0.2523]$, $p = 0.0722$), because higher TP gains in `LLM-with-context` are offset in accuracy by higher FP counts.",
        "- **Rule-only vs Hybrid:** `Rule-only` has significantly higher accuracy on `pre` ($p_{\\text{Holm}} = 0.0016$) and `overlap` ($p_{\\text{raw}} = 0.0063$, $p_{\\text{BH}} = 0.0238$) due to `Hybrid`'s aggressive FP rate (32 FP on `pre`, 15 FP on `overlap`).",
        "- **LLM-only vs LLM-with-context:** `LLM-with-context` improves `multi` accuracy ($n_{01}=8, n_{10}=1$, $p_{\\text{raw}} = 0.0391$) and overall Macro-F1 ($\\Delta = +0.0533$, bootstrap $p = 0.0218$), though the single-category McNemar result does not survive multiplicity correction ($p_{\\text{Holm}} = 0.4297$).",
        "- **LLM-with-context vs Hybrid:** `LLM-with-context` strongly outperforms `Hybrid` in accuracy on `pre` ($n_{01}=0, n_{10}=21$, $p_{\\text{Holm}} < 0.0001$) and `overlap` ($n_{01}=1, n_{10}=11$, $p_{\\text{BH}} = 0.0238$).",
    ])
    OUT_MD_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_JSON_PATH} and {OUT_MD_PATH}")
    print("Reconciliation mismatches:", reconciliation_mismatches)


if __name__ == "__main__":
    main()
