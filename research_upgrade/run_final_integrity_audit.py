"""Final Research Integrity Audit — Consolidated Offline Verification Script.

Covers:
- Priority 1: N=44 sensitivity recomputation (TP, FP, FN, TN, P, R, F1, Macro-F1)
- Priority 2: Original Phase 10 provenance reconciliation
- Priority 6: LLM 3-run unanimity, notebook length comparison (62 vs 24),
              length/3 token estimate, and disputed LLM predictions sheet.
"""
from __future__ import annotations

import csv
import json
import statistics
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CKPT_PATH = ROOT / "eval" / "phase10_checkpoint.json"
COMMON_PATH = ROOT / "eval" / "phase10_common_evaluation.json"
GT_PATH = ROOT / "eval" / "yang_corpus" / "ground_truth" / "ground-truth.csv"
NB_DIR = ROOT / "eval" / "yang_corpus" / "notebooks"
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
    gt_bin = {nid: {c: binarize(raw_rows[nid][c]) for c in CATS} for nid in raw_rows}

    # Priority 1: N=44 sensitivity
    n44_metrics = score_subset(labeled_common, gt_bin, ckpt)

    # Priority 2: Phase 10 provenance
    status_counts = Counter(v.get("status") for v in ckpt.values())
    cond_counts = Counter(v.get("condition") for v in ckpt.values())
    cond_status = {
        c: dict(Counter(v.get("status") for v in ckpt.values() if v.get("condition") == c))
        for c in CONDS
    }
    preflight_deferred = sum(
        1 for v in ckpt.values()
        if v.get("status") == "deferred" and "preflight" in str(v.get("error", "")).lower()
    )
    runtime_deferred = sum(
        1 for v in ckpt.values()
        if v.get("status") == "deferred" and "preflight" not in str(v.get("error", "")).lower()
    )

    # Priority 6: Agreement/unanimity across 3 LLM runs on N=62
    unanimity = {}
    for cond in ("llm_only", "llm_with_context", "hybrid"):
        unanimity[cond] = {}
        for c in CATS:
            unanimous = 0
            split = 0
            for nid in common_n62:
                votes = [ckpt[f"{cond}:{nid}:run_{i}"]["predictions"][c] for i in range(3)]
                if len(set(votes)) == 1:
                    unanimous += 1
                else:
                    split += 1
            unanimity[cond][c] = {
                "unanimous": unanimous,
                "split": split,
                "unanimity_rate": round(unanimous / len(common_n62), 4),
            }

    # Priority 6: Notebook lengths (62 scored vs 24 deferred)
    all_nbs = sorted(raw_rows.keys())
    deferred_nbs = [nid for nid in all_nbs if nid not in set(common_n62)]

    def nb_char_len(nid: str) -> int:
        p = NB_DIR / f"{nid}.ipynb"
        if not p.exists():
            return 0
        nb = json.loads(p.read_text(encoding="utf-8"))
        return sum(
            len("".join(cell.get("source", [])))
            for cell in nb.get("cells", [])
            if cell.get("cell_type") == "code"
        )

    len_62 = [nb_char_len(nid) for nid in common_n62]
    len_24 = [nb_char_len(nid) for nid in deferred_nbs]

    # Priority 6: Disputed LLM predictions sheet (where llm_only or llm_with_context != gt)
    disputed_rows = []
    for nid in common_n62:
        for c in CATS:
            g = gt_bin[nid][c]
            p_lo = [ckpt[f"llm_only:{nid}:run_{i}"]["predictions"][c] for i in range(3)].count(True) > 1
            p_lc = [ckpt[f"llm_with_context:{nid}:run_{i}"]["predictions"][c] for i in range(3)].count(True) > 1
            if p_lo != g or p_lc != g:
                disputed_rows.append([nid, c, g, p_lo, p_lc, raw_rows[nid][c].strip()])

    with open(OUT_DIR / "disputed_llm_predictions.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["nb_id", "category", "gt_binary", "llm_only_pred", "llm_with_context_pred", "raw_gt_label"])
        w.writerows(disputed_rows)

    audit_payload = {
        "priority1_n44": {
            "N": len(labeled_common),
            "metrics": n44_metrics,
        },
        "priority2_provenance": {
            "total_ckpt_entries": len(ckpt),
            "status_counts": dict(status_counts),
            "preflight_deferred": preflight_deferred,
            "runtime_deferred": runtime_deferred,
            "per_condition_counts": dict(cond_counts),
            "per_condition_status": cond_status,
            "common_N62": len(common_n62),
            "unconstrained_conditions": list(ce.get("architecture_metrics_unconstrained", {}).keys()),
        },
        "priority6_offline": {
            "unanimity_N62": unanimity,
            "scored_62_code_chars": {
                "mean": round(statistics.mean(len_62), 1),
                "median": round(statistics.median(len_62), 1),
                "min": min(len_62),
                "max": max(len_62),
                "est_tokens_len_div_3_mean": round(statistics.mean(len_62) / 3.0, 1),
            },
            "deferred_24_code_chars": {
                "count": len(len_24),
                "mean": round(statistics.mean(len_24), 1) if len_24 else 0,
                "median": round(statistics.median(len_24), 1) if len_24 else 0,
                "min": min(len_24) if len_24 else 0,
                "max": max(len_24) if len_24 else 0,
                "est_tokens_len_div_3_mean": round(statistics.mean(len_24) / 3.0, 1) if len_24 else 0,
            },
            "disputed_llm_predictions_count": len(disputed_rows),
        },
    }
    with open(OUT_DIR / "final_integrity_audit_data.json", "w", encoding="utf-8") as f:
        json.dump(audit_payload, f, indent=2)
    print("Audit script completed successfully.")


if __name__ == "__main__":
    main()
