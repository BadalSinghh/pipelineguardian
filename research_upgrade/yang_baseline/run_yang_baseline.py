"""Phase 4: Yang Static Analyzer Baseline (using committed analysis-result.csv).

Evaluates the upstream Yang et al. (ASE '22) static analyzer output preserved in
eval/yang_corpus/ground_truth/analysis-result.csv on the N=62 common population.
"""
from __future__ import annotations

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
COMMON_PATH = ROOT / "eval" / "phase10_common_evaluation.json"
GT_PATH = ROOT / "eval" / "yang_corpus" / "ground_truth" / "ground-truth.csv"
ANALYSIS_PATH = ROOT / "eval" / "yang_corpus" / "ground_truth" / "analysis-result.csv"
OUT_DIR = Path(__file__).resolve().parent

CATS = ("pre", "overlap", "multi")


def binarize(v: str) -> bool:
    return v.strip().upper().startswith("Y")


def main() -> None:
    with open(COMMON_PATH, encoding="utf-8") as f:
        ce = json.load(f)
    with open(GT_PATH, encoding="utf-8") as f:
        gt = {r["nb"].strip(): {c: binarize(r[c]) for c in CATS} for r in csv.DictReader(f)}
    with open(ANALYSIS_PATH, encoding="utf-8") as f:
        ar = {r["nb"].strip(): r for r in csv.DictReader(f)}

    common_n62 = ce["population"]["common_notebook_ids"]
    covered = [nid for nid in common_n62 if nid in ar]
    missing = [nid for nid in common_n62 if nid not in ar]

    per_cat = {}
    for c in CATS:
        tp = fp = fn = tn = 0
        for nid in covered:
            g = gt[nid][c]
            p = binarize(ar[nid][c])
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

    payload = {
        "source": "eval/yang_corpus/ground_truth/analysis-result.csv (upstream Yang et al. ASE '22 static analyzer output)",
        "common_N": len(common_n62),
        "covered_N": len(covered),
        "missing_from_analysis_result": missing,
        "per_category": per_cat,
        "macro_f1": macro_f1,
    }
    with open(OUT_DIR / "yang_baseline_results.json", "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    print(f"Yang upstream analysis-result.csv coverage on N=62: {len(covered)}/62 (missing={len(missing)})")
    print(f"Yang static analyzer Macro-F1 (N={len(covered)}): {macro_f1}")
    for c in CATS:
        print(f"  {c}: {per_cat[c]}")


if __name__ == "__main__":
    main()
