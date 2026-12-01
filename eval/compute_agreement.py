"""
compute_agreement.py — Script to compute inter-rater or self-relabeling agreement.

Takes two ground-truth JSON files (annotator_1.json and annotator_2.json)
and computes percent agreement and Cohen's Kappa over labeled categories.

Usage:
    python -m eval.compute_agreement --ann1 path/to/ann1.json --ann2 path/to/ann2.json

Optional:
    --output  path/to/results.json
        If supplied, the machine-readable result dict is written to this path.
    --summary path/to/summary.txt
        If supplied, a human-readable agreement summary is written to this path.

Output JSON schema:
    {
      "computed_at": "<ISO-8601 timestamp>",
      "ann1_path": "<absolute path>",
      "ann2_path": "<absolute path>",
      "notebooks_evaluated": <int>,      # common IDs matched
      "total_label_pairs": <int>,        # non-null paired label items counted
      "excluded_ids_ann1_only": [...],   # IDs in ann1 not present in ann2
      "excluded_ids_ann2_only": [...],   # IDs in ann2 not present in ann1
      "percent_agreement": <float>,
      "cohens_kappa": <float | null>,    # null when kappa is undefined
      "kappa_note": "<explanation when kappa is null or undefined>",
      "per_subcheck": {
          "<check_name>": {
              "percent_agreement": <float>,
              "count": <int>
          }, ...
      }
    }

On error (no common IDs, no usable label pairs), an "error" key is returned
instead of the metric keys, along with diagnostic fields.
"""

from __future__ import annotations

import argparse
import json
import os
from datetime import datetime, timezone


VALID_LABELS = (True, False, None)


def compute_kappa(po: float, pe: float) -> float:
    """Compute Cohen's kappa given observed agreement *po* and expected *pe*.

    Returns 1.0 when pe == 1.0 (all annotators agree on the same class, so
    kappa is mathematically undefined; the convention of returning 1.0 is
    used by sklearn and is documented in the output ``kappa_note`` field).
    """
    if pe == 1.0:
        return 1.0
    return (po - pe) / (1.0 - pe)


def _extract_label_map(data: dict) -> dict[str, dict]:
    """Return a flat map of {case_id: {check_name: label_value}} from a JSON blob.

    Supports two source formats:
      - ``{"notebooks": {<id>: {"labels": {...}}, ...}}``  (real-world corpus)
      - ``{"test_cases": [{"id": ..., "labels": {...}}, ...]}``  (curated benchmark)
    """
    if "notebooks" in data and isinstance(data["notebooks"], dict):
        res = {}
        for k, v in data["notebooks"].items():
            res[k] = v.get("labels", {})
        return res
    if "test_cases" in data and isinstance(data["test_cases"], list):
        res = {}
        for item in data["test_cases"]:
            item_id = item.get("id")
            if not item_id:
                continue
            if "labels" in item:
                res[item_id] = item["labels"]
            elif "sub_check" in item:
                res[item_id] = {item["sub_check"]: item.get("expected_issue")}
        return res
    return {}


def evaluate_agreement(ann1_path: str, ann2_path: str) -> dict:
    """Compute inter-rater or self-relabeling agreement between two annotation files.

    Parameters
    ----------
    ann1_path, ann2_path : str
        Paths to two JSON annotation files in the supported formats.

    Returns
    -------
    dict
        On success: metric keys (notebooks_evaluated, total_label_pairs,
        percent_agreement, cohens_kappa, kappa_note, per_subcheck,
        excluded_ids_ann1_only, excluded_ids_ann2_only, computed_at,
        ann1_path, ann2_path).

        On failure: {"error": "<reason>", ...diagnostic fields...}
    """
    computed_at = datetime.now(timezone.utc).isoformat()

    with open(ann1_path, "r", encoding="utf-8") as f:
        data1 = json.load(f)
    with open(ann2_path, "r", encoding="utf-8") as f:
        data2 = json.load(f)

    nbs1 = _extract_label_map(data1)
    nbs2 = _extract_label_map(data2)

    all_ids_1 = set(nbs1.keys())
    all_ids_2 = set(nbs2.keys())
    common_ids = sorted(all_ids_1 & all_ids_2)
    excluded_ann1_only = sorted(all_ids_1 - all_ids_2)
    excluded_ann2_only = sorted(all_ids_2 - all_ids_1)

    if not common_ids:
        return {
            "error": "No common notebook IDs found between the two files.",
            "computed_at": computed_at,
            "ann1_path": ann1_path,
            "ann2_path": ann2_path,
            "ann1_id_count": len(all_ids_1),
            "ann2_id_count": len(all_ids_2),
            "excluded_ids_ann1_only": excluded_ann1_only,
            "excluded_ids_ann2_only": excluded_ann2_only,
        }

    total_items = 0
    agreements = 0

    p1_pos = 0
    p2_pos = 0

    subcheck_stats: dict[str, dict[str, int]] = {}

    for nb_id in common_ids:
        l1 = nbs1[nb_id]
        l2 = nbs2[nb_id]

        for check_name, val1 in l1.items():
            if val1 is None:
                continue
            val2 = l2.get(check_name)
            if val2 is None:
                continue

            total_items += 1
            if val1 == val2:
                agreements += 1

            if val1:
                p1_pos += 1
            if val2:
                p2_pos += 1

            if check_name not in subcheck_stats:
                subcheck_stats[check_name] = {"total": 0, "agree": 0}
            subcheck_stats[check_name]["total"] += 1
            if val1 == val2:
                subcheck_stats[check_name]["agree"] += 1

    if total_items == 0:
        return {
            "error": "No overlapping non-null labels found to compute agreement.",
            "computed_at": computed_at,
            "ann1_path": ann1_path,
            "ann2_path": ann2_path,
            "notebooks_evaluated": len(common_ids),
            "excluded_ids_ann1_only": excluded_ann1_only,
            "excluded_ids_ann2_only": excluded_ann2_only,
        }

    po = agreements / total_items

    # Chance agreement (binary label: positive vs. negative)
    p1 = p1_pos / total_items
    q1 = 1.0 - p1
    p2 = p2_pos / total_items
    q2 = 1.0 - p2

    pe = (p1 * p2) + (q1 * q2)
    kappa = compute_kappa(po, pe)

    # Document when kappa is undefined (pe == 1.0 means both annotators
    # always chose the same class, making chance agreement = 1.0 and the
    # formula 0/0; the convention of returning 1.0 is used).
    kappa_note = ""
    if pe == 1.0:
        kappa_note = (
            "pe == 1.0: all annotators selected the same class for every item. "
            "Kappa is mathematically undefined (0/0); returning 1.0 by convention."
        )

    per_subcheck = {}
    for sc, stats in subcheck_stats.items():
        per_subcheck[sc] = {
            "percent_agreement": round(stats["agree"] / stats["total"], 4) if stats["total"] else 0.0,
            "count": stats["total"],
        }

    return {
        "computed_at": computed_at,
        "ann1_path": ann1_path,
        "ann2_path": ann2_path,
        "notebooks_evaluated": len(common_ids),
        "total_label_pairs": total_items,
        "excluded_ids_ann1_only": excluded_ann1_only,
        "excluded_ids_ann2_only": excluded_ann2_only,
        "percent_agreement": round(po, 4),
        "cohens_kappa": round(kappa, 4),
        "kappa_note": kappa_note,
        "per_subcheck": per_subcheck,
    }


def _write_summary(result: dict, summary_path: str) -> None:
    """Write a human-readable plain-text summary of *result* to *summary_path*."""
    lines = [
        "# Inter-Rater Agreement Summary",
        f"Computed at : {result.get('computed_at', 'unknown')}",
        f"Annotator 1 : {result.get('ann1_path', 'unknown')}",
        f"Annotator 2 : {result.get('ann2_path', 'unknown')}",
        "",
    ]
    if "error" in result:
        lines.append(f"ERROR: {result['error']}")
        for k in ("ann1_id_count", "ann2_id_count",
                  "excluded_ids_ann1_only", "excluded_ids_ann2_only"):
            if k in result:
                lines.append(f"  {k}: {result[k]}")
    else:
        lines += [
            f"Notebooks evaluated (common IDs)    : {result['notebooks_evaluated']}",
            f"Total label pairs counted            : {result['total_label_pairs']}",
            f"IDs in ann1 only (excluded)          : {len(result.get('excluded_ids_ann1_only', []))}",
            f"IDs in ann2 only (excluded)          : {len(result.get('excluded_ids_ann2_only', []))}",
            "",
            f"Percent agreement (Po)               : {result['percent_agreement']:.4f}",
            f"Cohen's kappa (κ)                    : {result['cohens_kappa']:.4f}",
        ]
        if result.get("kappa_note"):
            lines.append(f"Kappa note                           : {result['kappa_note']}")
        if result.get("per_subcheck"):
            lines.append("")
            lines.append("Per-sub-check breakdown:")
            for sc, stats in result["per_subcheck"].items():
                lines.append(
                    f"  {sc:<35} agreement={stats['percent_agreement']:.4f}  n={stats['count']}"
                )
    lines.append("")

    os.makedirs(os.path.dirname(os.path.abspath(summary_path)), exist_ok=True)
    with open(summary_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Compute agreement between two annotation sets")
    parser.add_argument("--ann1", required=True, help="Path to Annotator 1 JSON file")
    parser.add_argument("--ann2", required=True, help="Path to Annotator 2 JSON file")
    parser.add_argument(
        "--output", default="",
        help="Optional path to write machine-readable JSON results.",
    )
    parser.add_argument(
        "--summary", default="",
        help="Optional path to write a human-readable plain-text summary.",
    )
    args = parser.parse_args()

    results = evaluate_agreement(args.ann1, args.ann2)
    print(json.dumps(results, indent=2))

    if args.output:
        os.makedirs(os.path.dirname(os.path.abspath(args.output)) or ".", exist_ok=True)
        with open(args.output, "w", encoding="utf-8") as fout:
            json.dump(results, fout, indent=2)
        print(f"\nMachine-readable results written to: {args.output}")

    if args.summary:
        _write_summary(results, args.summary)
        print(f"Human-readable summary written to: {args.summary}")
