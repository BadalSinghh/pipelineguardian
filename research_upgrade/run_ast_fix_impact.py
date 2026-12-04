"""Post-fix exploratory offline comparison of old vs new _find_split_line on Yang notebooks.

Does NOT modify any eval/phase10_* file, ground truth, or recorded result.
"""
from __future__ import annotations

import ast
import csv
from pathlib import Path

from pipelineguardian.tools import leakage_detector
from pipelineguardian.tools.notebook_parser import parse_notebook

ROOT = Path(__file__).resolve().parents[1]
NB_DIR = ROOT / "eval" / "yang_corpus" / "notebooks"
OUT_CSV = Path(__file__).resolve().parent / "ast_fix_impact.csv"


def old_find_split_line(tree):
    for node in ast.walk(tree):
        if isinstance(node, ast.Call) and leakage_detector._call_name(node) == "train_test_split":
            return node.lineno
    return None


def main() -> None:
    rows = []
    changed = 0
    for nb_path in sorted(NB_DIR.glob("*.ipynb")):
        try:
            pset = parse_notebook(str(nb_path))
            tree = ast.parse(pset.source)
        except Exception:
            continue
        old_line = old_find_split_line(tree)
        new_line = leakage_detector._find_split_line(tree)
        diff = old_line != new_line
        if diff:
            changed += 1
        rows.append([
            "post_fix_exploratory",
            nb_path.stem,
            old_line if old_line is not None else "",
            new_line if new_line is not None else "",
            diff,
        ])

    with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["analysis_type", "nb_id", "old_split_line", "new_split_line", "split_line_changed"])
        w.writerows(rows)
    print(f"Processed {len(rows)} notebooks; split_line_changed={changed}")


if __name__ == "__main__":
    main()
