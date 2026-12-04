"""Post-fix exploratory offline comparison of old vs new _find_split_line on the 86 Phase 10 notebooks.

Takes its notebook list from eval/phase10_checkpoint.json (rule_only entries, N=86),
uses the repaired copy of nb_334, excludes nb_1449, and fails loudly on any
missing or unparseable notebook. Does NOT modify any eval/phase10_* file.
"""
from __future__ import annotations

import ast
import csv
import json
from pathlib import Path

from pipelineguardian.models import Category
from pipelineguardian.tools import leakage_detector
from pipelineguardian.tools.notebook_parser import parse_notebook

ROOT = Path(__file__).resolve().parents[1]
CKPT_PATH = ROOT / "eval" / "phase10_checkpoint.json"
COMMON_PATH = ROOT / "eval" / "phase10_common_evaluation.json"
NB_DIR = ROOT / "eval" / "yang_corpus" / "notebooks"
REPAIR_DIR = ROOT / "eval" / "yang_corpus" / "repairs"
OUT_CSV = Path(__file__).resolve().parent / "ast_fix_impact.csv"


def old_find_split_line(tree):
    for node in ast.walk(tree):
        if isinstance(node, ast.Call) and leakage_detector._call_name(node) == "train_test_split":
            return node.lineno
    return None


def main() -> None:
    with open(CKPT_PATH, encoding="utf-8") as f:
        ckpt = json.load(f)
    with open(COMMON_PATH, encoding="utf-8") as f:
        common_n62 = set(json.load(f)["population"]["common_notebook_ids"])

    nb_ids = sorted(
        k.split(":")[1]
        for k, v in ckpt.items()
        if v.get("condition") == "rule_only"
    )
    assert len(nb_ids) == 86, f"Expected 86 rule_only notebooks, got {len(nb_ids)}"
    assert not any("nb_1449" in nid for nid in nb_ids), "nb_1449 must be excluded"

    new_find_split_line = leakage_detector._find_split_line
    rows = []
    split_changed = 0
    pred_changed = 0
    ckpt_mismatches = 0

    for nid in nb_ids:
        parts = Path(nid).parts
        flat_name = f"{parts[-2]}-{Path(parts[-1]).stem}.ipynb" if len(parts) >= 2 else f"{Path(nid).stem}.ipynb"
        if "nb_334" in nid:
            nb_path = REPAIR_DIR / flat_name
        else:
            nb_path = NB_DIR / flat_name
        if not nb_path.exists():
            raise FileNotFoundError(f"Missing notebook: {nb_path} (from {nid})")

        pset = parse_notebook(str(nb_path))
        tree = ast.parse(pset.source)

        old_line = old_find_split_line(tree)
        new_line = new_find_split_line(tree)

        leakage_detector._find_split_line = old_find_split_line
        old_issues = leakage_detector.run(pset)
        old_pre = any(i.category == Category.PREPROCESSING for i in old_issues)

        leakage_detector._find_split_line = new_find_split_line
        new_issues = leakage_detector.run(pset)
        new_pre = any(i.category == Category.PREPROCESSING for i in new_issues)

        ckpt_pre = ckpt[f"rule_only:{nid}:run_0"]["predictions"]["pre"]
        ckpt_match = old_pre == ckpt_pre

        if old_line != new_line:
            split_changed += 1
        if old_pre != new_pre:
            pred_changed += 1
        if not ckpt_match:
            ckpt_mismatches += 1

        rows.append([
            "post_fix_exploratory",
            nid,
            nid in common_n62,
            old_line if old_line is not None else "",
            new_line if new_line is not None else "",
            old_line != new_line,
            old_pre,
            new_pre,
            old_pre != new_pre,
            ckpt_pre,
            ckpt_match,
        ])

    with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow([
            "analysis_type",
            "nb_id",
            "in_n62",
            "old_split_line",
            "new_split_line",
            "split_line_changed",
            "old_rule_pre",
            "new_rule_pre",
            "pred_changed",
            "ckpt_rule_pre",
            "ckpt_match",
        ])
        w.writerows(rows)

    print(
        f"rows={len(rows)}, split_line_changed={split_changed}, "
        f"pred_changed={pred_changed}, ckpt_mismatches={ckpt_mismatches}"
    )


if __name__ == "__main__":
    main()
