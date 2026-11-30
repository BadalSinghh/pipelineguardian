"""
Regression tests for Teammate 2: Statistical Evaluation & Reproducibility Benchmark.
"""

import json
from pathlib import Path

from eval.run_reproducibility_benchmark import (
    DIMENSIONS,
    calculate_metrics,
    predict_unpinned_install,
    run_project_detector,
)
from eval.run_statistical_evaluation import (
    adjust_bh,
    adjust_holm,
    build_results_by_condition,
    compute_contingency,
    verify_zero_discordant_handling,
)
from eval.yang_eval import compare_architectures

ROOT = Path(__file__).resolve().parent.parent
COMMON_EVAL_PATH = ROOT / "eval" / "phase10_common_evaluation.json"
REPRO_GT_PATH = ROOT / "eval" / "reproducibility_benchmark" / "ground_truth.json"


def test_compare_architectures_matches_phase10_common_n62():
    common = json.loads(COMMON_EVAL_PATH.read_text(encoding="utf-8"))
    preds = common["predictions_common_N62"]
    gt = common["ground_truth_common_N62"]
    stored = common["pairwise_mcnemar_tests"]

    ordered = {
        k: build_results_by_condition(preds)[k]
        for k in ("rule_only", "llm_only", "llm_with_context", "hybrid")
    }
    actual = compare_architectures(ordered, gt)

    common_nbs = sorted(gt.keys())
    assert len(common_nbs) == 62

    for pair_key, pair_stored in stored.items():
        assert pair_key in actual
        assert actual[pair_key]["n_paired"] == 62
        for col in ("pre", "overlap", "multi"):
            ca = actual[pair_key][col]
            st = pair_stored[col]
            assert ca["n01"] == st["n01"]
            assert ca["n10"] == st["n10"]
            assert ca["statistic"] == st["statistic"]
            assert ca["p_value"] == st["p_value"]

            pa = [bool(preds[pair_key.split("_vs_")[0]][nb][col]) for nb in common_nbs]
            pb = [bool(preds[pair_key.split("_vs_")[1]][nb][col]) for nb in common_nbs]
            gv = [bool(gt[nb][col]) for nb in common_nbs]
            cont = compute_contingency(pa, pb, gv)
            assert cont["n00"] + cont["n01"] + cont["n10"] + cont["n11"] == 62
            assert cont["n00"] == st["contingency"]["n00"]
            assert cont["n11"] == st["contingency"]["n11"]


def test_mcnemar_zero_discordant_and_multiplicity():
    edge = verify_zero_discordant_handling()
    assert edge["zero_discordant_identical"]["n01"] == 0
    assert edge["zero_discordant_identical"]["n10"] == 0
    assert edge["zero_discordant_identical"]["statistic"] == 0.0
    assert edge["zero_discordant_identical"]["p_value"] == 1.0

    assert edge["empty_paired_input"]["n_paired"] == 0
    assert edge["empty_paired_input"]["statistic"] is None
    assert edge["empty_paired_input"]["p_value"] is None

    # Monotonicity of Holm and BH adjustments
    raw = [0.0001, 0.0391, 0.5000]
    holm = adjust_holm(raw)
    bh = adjust_bh(raw)
    assert holm[0] <= holm[1] <= holm[2]
    assert bh[0] <= bh[1] <= bh[2]
    assert all(h >= b - 1e-12 for h, b in zip(holm, bh))


def test_reproducibility_benchmark_20_cases():
    data = json.loads(REPRO_GT_PATH.read_text(encoding="utf-8"))
    cases = data["test_cases"]
    assert len(cases) == 20
    assert len({c["id"] for c in cases}) == 20

    check_map = {
        "missing_python_seed": "missing_seed_python_random",
        "missing_numpy_seed": "missing_seed_numpy",
        "missing_pytorch_seed": "missing_seed_torch",
        "missing_random_state": "missing_random_state",
    }

    rows = []
    for c in cases:
        checks = list(check_map) if c["sub_check"] == "all" else [c["sub_check"]]
        det_issues = run_project_detector(c["code"])
        for dim in checks:
            assert dim in DIMENSIONS
            if dim == "unpinned_dependencies":
                pred = predict_unpinned_install(c["code"])
            else:
                pred = check_map[dim] in det_issues
            rows.append({"expected": bool(c["expected_issue"]), "predicted": pred})

    overall = calculate_metrics(rows)
    assert overall == {
        "n": 23,
        "tp": 8,
        "fp": 0,
        "fn": 0,
        "tn": 15,
        "precision": 1.0,
        "recall": 1.0,
        "f1": 1.0,
        "correct": 23,
    }
