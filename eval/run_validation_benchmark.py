"""
run_validation_benchmark.py — Executes validation_strategy_reviewer against
ground_truth.json and writes a reproducible per-case JSON result file.

Usage:
    python -m eval.run_validation_benchmark
    python -m eval.run_validation_benchmark --output path/to/results.json

The output file records every case's prediction, reasoning, correctness,
and abstention status, together with the confusion matrix, accuracy, LLM
model identifier, and prompt version.  No API keys or environment-variable
values are ever written to the output file.
"""

import argparse
import json
import os
from datetime import datetime, timezone
from dotenv import load_dotenv
load_dotenv()

from pipelineguardian.tools.schema_inspector import SchemaSignals
from pipelineguardian.tools.notebook_parser import ParsedSource
from pipelineguardian.tools.validation_strategy_reviewer import review

HERE = os.path.dirname(__file__)
DEFAULT_OUTPUT = os.path.join(HERE, "validation_benchmark", "results_latest.json")


def run_benchmark(output_path: str | None = None) -> dict:
    """
    Execute the full validation-strategy benchmark and return a result dict.

    Parameters
    ----------
    output_path : str or None
        If provided, the result dict is serialised to this path as JSON.
        Pass None to skip writing (useful in tests).

    Returns
    -------
    dict with keys:
        run_timestamp, llm_model, prompt_version, benchmark_version,
        n_cases, accuracy, tp, fp, fn, tn, cases

    Each entry in ``cases`` has:
        id, signal_type, expected_appropriate, predicted_appropriate,
        correct, abstained_gate, reasoning
    """
    from pipelineguardian.llm_config import LLM_MODEL, PROMPT_VERSION

    gt_path = os.path.join(HERE, "validation_benchmark", "ground_truth.json")
    with open(gt_path, "r", encoding="utf-8") as f:
        benchmark = json.load(f)

    print(f"Running validation strategy benchmark on {len(benchmark['test_cases'])} cases...\n")
    cases = []
    tp = fp = tn = fn = 0

    for tc in benchmark["test_cases"]:
        pset = ParsedSource(source=tc["code"], path=tc["id"], is_notebook=False, line_to_cell={})
        sig = SchemaSignals(
            timestamp_columns=tc["signals"]["timestamp_columns"],
            group_columns=tc["signals"]["group_columns"],
            imbalance=tc["signals"]["imbalance"]
        )
        expected_app = tc["expected_is_appropriate"]

        if not sig.has_trigger:
            pred_app = True
            reasoning = "Skipped by schema_inspector gate (no signals)"
            abstained = True
        else:
            abstained = False
            try:
                issues = review(pset, sig)
                pred_app = (len(issues) == 0)
                reasoning = issues[0].message if issues else "LLM judged strategy appropriate."
            except Exception as e:
                pred_app = True
                reasoning = f"FAILED: {e}"
                abstained = True

        is_correct = (pred_app == expected_app)

        gt_issue = not expected_app
        pred_issue = not pred_app

        if gt_issue and pred_issue:
            tp += 1
        elif not gt_issue and pred_issue:
            fp += 1
        elif gt_issue and not pred_issue:
            fn += 1
        else:
            tn += 1

        cases.append({
            "id": tc["id"],
            "signal_type": tc["signal_type"],
            "expected_appropriate": expected_app,
            "predicted_appropriate": pred_app,
            "correct": is_correct,
            "abstained_gate": abstained,
            "reasoning": reasoning,
        })

        status_str = "PASS" if is_correct else "FAIL"
        print(f"[{status_str}] {tc['id']} (signal: {tc['signal_type']})")
        print(f"       Expected Appropriate: {expected_app} | Predicted Appropriate: {pred_app}")
        print(f"       Reasoning: {reasoning}\n")

    n = len(cases)
    accuracy = sum(c["correct"] for c in cases) / n

    print("=" * 70)
    print(f"VALIDATION STRATEGY BENCHMARK SUMMARY")
    print(f"Accuracy: {sum(c['correct'] for c in cases)} / {n} = {accuracy:.4f}")
    print(f"Confusion Matrix (Target = Strategy Mismatch / Inappropriate):")
    print(f"  TP={tp} (Correctly caught mismatch)")
    print(f"  FP={fp} (False alarm on appropriate strategy)")
    print(f"  FN={fn} (Missed actual mismatch)")
    print(f"  TN={tn} (Correctly recognized appropriate strategy)")
    print("=" * 70)

    result = {
        "run_timestamp": datetime.now(timezone.utc).isoformat(),
        "llm_model": LLM_MODEL,
        "prompt_version": PROMPT_VERSION,
        "benchmark_version": benchmark.get("version", "unknown"),
        "n_cases": n,
        "accuracy": round(accuracy, 4),
        "tp": tp,
        "fp": fp,
        "fn": fn,
        "tn": tn,
        "cases": cases,
    }

    if output_path is not None:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(result, f, indent=2)
        print(f"\nResults written to: {output_path}")

    return result


def main():
    parser = argparse.ArgumentParser(
        description="Run the validation-strategy benchmark and persist per-case results."
    )
    parser.add_argument(
        "--output",
        default=DEFAULT_OUTPUT,
        help=(
            "Path to write the JSON results file. "
            f"Default: {DEFAULT_OUTPUT}"
        ),
    )
    args = parser.parse_args()
    run_benchmark(output_path=args.output)


if __name__ == "__main__":
    main()
