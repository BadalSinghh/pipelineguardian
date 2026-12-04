"""Phase 5: Statistical Strengthening (Holm-Bonferroni on 6 Bootstrap Contrasts,
95% Clopper-Pearson CIs for Precision/Recall, and Micro-F1 on N=62).
Pure-Python exact binomial math (no scipy dependency required).
"""
from __future__ import annotations

import csv
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
COMMON_PATH = ROOT / "eval" / "phase10_common_evaluation.json"
OUT_DIR = Path(__file__).resolve().parent

CATS = ("pre", "overlap", "multi")
CONDS = ("rule_only", "llm_only", "llm_with_context", "hybrid")


def binom_cdf_upper(k: int, n: int, p: float) -> float:
    """P(X >= k) for X ~ Binomial(n, p)."""
    return sum(math.comb(n, i) * (p ** i) * ((1.0 - p) ** (n - i)) for i in range(k, n + 1))


def binom_cdf_lower(k: int, n: int, p: float) -> float:
    """P(X <= k) for X ~ Binomial(n, p)."""
    return sum(math.comb(n, i) * (p ** i) * ((1.0 - p) ** (n - i)) for i in range(0, k + 1))


def clopper_pearson(k: int, n: int, alpha: float = 0.05) -> tuple[float | None, float | None]:
    """Exact two-sided (1 - alpha) Clopper-Pearson CI for k/n."""
    if n == 0:
        return None, None
    half = alpha / 2.0
    if k == 0:
        lo = 0.0
    else:
        a, b = 0.0, 1.0
        for _ in range(60):
            mid = 0.5 * (a + b)
            if binom_cdf_upper(k, n, mid) < half:
                a = mid
            else:
                b = mid
        lo = 0.5 * (a + b)

    if k == n:
        hi = 1.0
    else:
        a, b = 0.0, 1.0
        for _ in range(60):
            mid = 0.5 * (a + b)
            if binom_cdf_lower(k, n, mid) < half:
                b = mid
            else:
                a = mid
        hi = 0.5 * (a + b)
    return round(lo, 4), round(hi, 4)


def adjust_holm(pvals: list[float]) -> list[float]:
    m = len(pvals)
    order = sorted(range(m), key=lambda i: pvals[i])
    adj = [0.0] * m
    run_max = 0.0
    for rank, idx in enumerate(order):
        val = min(1.0, pvals[idx] * (m - rank))
        run_max = max(run_max, val)
        adj[idx] = round(run_max, 4)
    return adj


def main() -> None:
    with open(COMMON_PATH, encoding="utf-8") as f:
        ce = json.load(f)

    boot = ce["pairwise_bootstrap_macro_f1"]
    pair_keys = list(boot.keys())
    raw_p = [boot[k]["p_value"] for k in pair_keys]
    holm_p = adjust_holm(raw_p)

    bootstrap_holm = []
    for k, rp, hp in zip(pair_keys, raw_p, holm_p):
        bootstrap_holm.append({
            "contrast": k,
            "observed_diff": boot[k]["observed_diff"],
            "ci_95": boot[k]["ci_95"],
            "p_raw": rp,
            "p_holm_6": hp,
            "sig_holm_0_05": hp < 0.05,
        })

    m62 = ce["architecture_metrics_common_N62"]
    cp_rows = []
    micro_f1 = {}
    for cond in CONDS:
        tot_tp = tot_fp = tot_fn = 0
        for cat in CATS:
            d = m62[cond]["per_category"][cat]
            tp, fp, fn = d["tp"], d["fp"], d["fn"]
            tot_tp += tp
            tot_fp += fp
            tot_fn += fn
            p_lo, p_hi = clopper_pearson(tp, tp + fp)
            r_lo, r_hi = clopper_pearson(tp, tp + fn)
            cp_rows.append({
                "condition": cond, "category": cat,
                "tp": tp, "fp": fp, "fn": fn, "tn": d["tn"],
                "precision": d["precision"], "prec_ci95_lo": p_lo, "prec_ci95_hi": p_hi,
                "recall": d["recall"], "rec_ci95_lo": r_lo, "rec_ci95_hi": r_hi,
            })
        mp = tot_tp / (tot_tp + tot_fp) if (tot_tp + tot_fp) else 0.0
        mr = tot_tp / (tot_tp + tot_fn) if (tot_tp + tot_fn) else 0.0
        mf1 = (2 * mp * mr / (mp + mr)) if (mp + mr) else 0.0
        micro_f1[cond] = {
            "total_tp": tot_tp, "total_fp": tot_fp, "total_fn": tot_fn,
            "micro_precision": round(mp, 4), "micro_recall": round(mr, 4), "micro_f1": round(mf1, 4),
            "macro_f1": m62[cond]["macro_f1"],
        }

    payload = {
        "common_N": ce["population"]["common_scored_count_N"],
        "bootstrap_holm_6": bootstrap_holm,
        "micro_f1": micro_f1,
        "clopper_pearson_95": cp_rows,
    }
    with open(OUT_DIR / "strengthened_stats.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    with open(OUT_DIR / "clopper_pearson_cis.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(cp_rows[0].keys()))
        w.writeheader()
        w.writerows(cp_rows)

    print("Bootstrap contrasts with Holm(6):")
    for b in bootstrap_holm:
        print(f"  {b['contrast']}: diff={b['observed_diff']:+.4f}, p_raw={b['p_raw']}, p_holm={b['p_holm_6']}, sig={b['sig_holm_0_05']}")
    print("Micro-F1 vs Macro-F1:")
    for c, v in micro_f1.items():
        print(f"  {c}: Micro-F1={v['micro_f1']} | Macro-F1={v['macro_f1']}")


if __name__ == "__main__":
    main()
