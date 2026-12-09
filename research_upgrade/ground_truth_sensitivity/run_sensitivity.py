"""Phase 1: Ground-Truth Sensitivity Analysis (excluding blank/model=N* rows).

Preserves original N=62 results as baseline and recomputes all 4 architectures
on the labeled-only common subset (non-blank pre/overlap/multi).
"""
from __future__ import annotations

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CKPT_PATH = ROOT / "eval" / "phase10_checkpoint.json"
COMMON_PATH = ROOT / "eval" / "phase10_common_evaluation.json"
GT_PATH = ROOT / "eval" / "yang_corpus" / "ground_truth" / "ground-truth.csv"
OUT_DIR = Path(__file__).resolve().parent

CATS = ("pre", "overlap", "multi")
CONDS = ("rule_only", "llm_only", "llm_with_context", "hybrid")


def binarize(v: str) -> bool:
    return v.strip().upper().startswith("Y")


def score_subset(nb_ids: list[str], gt: dict, ckpt: dict) -> dict:
    out = {}
    for cond in CONDS:
        req = 1 if cond == "rule_only" else 3
        per_cat = {}
        for c in CATS:
            tp = fp = fn = tn = 0
            for nid in nb_ids:
                g = gt[nid][c]
                if cond == "rule_only":
                    p = ckpt[f"{cond}:{nid}:run_0"]["predictions"][c]
                else:
                    votes = [ckpt[f"{cond}:{nid}:run_{i}"]["predictions"][c] for i in range(req)]
                    p = votes.count(True) > 1
                if g and p:
                    tp += 1
                elif not g and p:
                    fp += 1
                elif g and not p:
                    fn += 1
                else:
                    tn += 1
            prec = tp / (tp + fp) if (tp + fp) else 0.0
            rec = tp / (tp + fn) if (tp + fn) else 0.0
            f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) else 0.0
            per_cat[c] = {
                "tp": tp, "fp": fp, "fn": fn, "tn": tn,
                "precision": round(prec, 4), "recall": round(rec, 4), "f1": round(f1, 4),
            }
        macro_f1 = round(sum(per_cat[c]["f1"] for c in CATS) / 3.0, 4)
        out[cond] = {"per_category": per_cat, "macro_f1": macro_f1}
    return out


def main() -> None:
    with open(CKPT_PATH, encoding="utf-8") as f:
        ckpt = json.load(f)
    with open(COMMON_PATH, encoding="utf-8") as f:
        ce = json.load(f)
    with open(GT_PATH, encoding="utf-8") as f:
        raw_rows = {r["nb"].strip(): r for r in csv.DictReader(f)}

    common_n62 = ce["population"]["common_notebook_ids"]
    labeled_common = [
        nid for nid in common_n62
        if all(raw_rows[nid][c].strip() != "" for c in CATS)
    ]
    gt_bin = {
        nid: {c: binarize(raw_rows[nid][c]) for c in CATS}
        for nid in common_n62
    }

    labeled_metrics = score_subset(labeled_common, gt_bin, ckpt)
    prevalence_n44 = {c: sum(1 for nid in labeled_common if gt_bin[nid][c]) for c in CATS}

    payload = {
        "analysis": "Ground-Truth Sensitivity Analysis (Excluding Blank/Unlabeled Rows)",
        "original_common_N": len(common_n62),
        "labeled_common_N": len(labeled_common),
        "excluded_blank_in_common": len(common_n62) - len(labeled_common),
        "labeled_common_prevalence": prevalence_n44,
        "original_N62_macro_f1": {c: ce["architecture_metrics_common_N62"][c]["macro_f1"] for c in CONDS},
        "labeled_subset_metrics": labeled_metrics,
    }
    with open(OUT_DIR / "sensitivity_results.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    with open(OUT_DIR / "sensitivity_summary.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["condition", "N", "macro_f1", "pre_f1", "overlap_f1", "multi_f1"])
        for c in CONDS:
            m = labeled_metrics[c]
            w.writerow([c, len(labeled_common), m["macro_f1"],
                        m["per_category"]["pre"]["f1"], m["per_category"]["overlap"]["f1"], m["per_category"]["multi"]["f1"]])

    print(f"Labeled common N={len(labeled_common)} (excluded {len(common_n62)-len(labeled_common)} blank)")
    for c in CONDS:
        print(f"  {c}: Macro-F1={labeled_metrics[c]['macro_f1']} (orig N=62: {ce['architecture_metrics_common_N62'][c]['macro_f1']})")


if __name__ == "__main__":
    main()
