"""Phase 3: Post-hoc Hybrid-Filtered Analysis (Exploratory).

Verifies reconstruction assumptions against eval/phase10_checkpoint.json and
recomputes category-level metrics on N=62 when LLM-emitted PREPROCESSING
predictions are removed from hybrid while retaining rule_only PREPROCESSING.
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


def binarize(v: str) -> bool:
    return v.strip().upper().startswith("Y")


def main() -> None:
    with open(CKPT_PATH, encoding="utf-8") as f:
        ckpt = json.load(f)
    with open(COMMON_PATH, encoding="utf-8") as f:
        ce = json.load(f)
    with open(GT_PATH, encoding="utf-8") as f:
        gt = {
            r["nb"].strip(): {c: binarize(r[c]) for c in CATS}
            for r in csv.DictReader(f)
        }

    common_n62 = ce["population"]["common_notebook_ids"]

    # Verify assumption: every rule_only pre=True is also hybrid pre=True
    violations = []
    for nid in common_n62:
        r_pre = ckpt[f"rule_only:{nid}:run_0"]["predictions"]["pre"]
        h_votes = [ckpt[f"hybrid:{nid}:run_{i}"]["predictions"]["pre"] for i in range(3)]
        if r_pre and not (h_votes.count(True) > 1):
            violations.append(nid)

    assert not violations, f"Reconstruction assumption violated: {violations}"

    per_cat = {}
    for c in CATS:
        tp = fp = fn = tn = 0
        for nid in common_n62:
            g = gt[nid][c]
            if c == "pre":
                p = ckpt[f"rule_only:{nid}:run_0"]["predictions"]["pre"]
            else:
                votes = [ckpt[f"hybrid:{nid}:run_{i}"]["predictions"][c] for i in range(3)]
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
    orig_hybrid = ce["architecture_metrics_common_N62"]["hybrid"]

    payload = {
        "label": "Post-hoc hybrid-filtered analysis — exploratory, not part of the original planned comparison.",
        "common_N": len(common_n62),
        "assumption_verified_rule_pre_subset_of_hybrid": len(violations) == 0,
        "original_hybrid": orig_hybrid,
        "post_hoc_hybrid_filtered": {
            "per_category": per_cat,
            "macro_f1": macro_f1,
        },
        "delta_macro_f1": round(macro_f1 - orig_hybrid["macro_f1"], 4),
    }
    with open(OUT_DIR / "hybrid_filtered_results.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    print(f"Original hybrid Macro-F1: {orig_hybrid['macro_f1']}")
    print(f"Post-hoc hybrid-filtered Macro-F1: {macro_f1} (delta: {payload['delta_macro_f1']:+.4f})")


if __name__ == "__main__":
    main()
