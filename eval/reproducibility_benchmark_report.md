# Reproducibility Benchmark Report

## 1. Scope & Control Summary
- **Frozen synthetic ground-truth cases:** 20 (8 positive controls, 12 negative controls)
- **Scored check-level observations:** 23 (8 positive, 15 negative; `rep_20_fully_seeded_pipeline` expands across the 4 code-level dimensions)
- **Duplicate case IDs:** 0
- **Off-target false positives across all 20 cases:** 0

## 2. Overall Results (Benchmark Harness with Inline Pip Check)

| Metric | Result |
|---|---:|
| True Positives (TP) | 8 |
| False Positives (FP) | 0 |
| False Negatives (FN) | 0 |
| True Negatives (TN) | 15 |
| Precision | 1.0000 |
| Recall | 1.0000 |
| F1-score | 1.0000 |
| Correct observations | 23/23 |

### Strict Project-Detector-Only Baseline (`reproducibility_checker.run(pset)`)

- Without the benchmark's custom inline pip check, `rep_16_pip_install_unpinned` is a **False Negative** (TP=7, FP=0, FN=1, TN=15, P=1.0000, R=0.8750, F1=0.9333).

## 3. Per-Dimension Results

| Dimension | N | TP | FP | FN | TN | Precision | Recall | F1 | Source |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Python seed | 3 | 1 | 0 | 0 | 2 | 1.0000 | 1.0000 | 1.0000 | `reproducibility_checker.run` |
| NumPy seed | 4 | 1 | 0 | 0 | 3 | 1.0000 | 1.0000 | 1.0000 | `reproducibility_checker.run` |
| PyTorch seed | 3 | 1 | 0 | 0 | 2 | 1.0000 | 1.0000 | 1.0000 | `reproducibility_checker.run` |
| random_state | 11 | 4 | 0 | 0 | 7 | 1.0000 | 1.0000 | 1.0000 | `reproducibility_checker.run` |
| Dependency pinning | 2 | 1 | 0 | 0 | 1 | 1.0000 | 1.0000 | 1.0000 | `custom_inline_pip_check` |

## 4. Positive & Negative Controls Verification

- **Positive controls (8/8 matched with inline pip check; 7/8 with project detector alone):** `rep_01` (Python seed), `rep_03` (NumPy seed), `rep_06` (PyTorch seed), `rep_08` (`train_test_split`), `rep_10` (`RandomForestClassifier`), `rep_12` (`KMeans`), `rep_14` (`KFold(shuffle=True)`), and `rep_16` (inline unpinned `pip install`, matched only via custom inline pip check).
- **Negative controls (12/12 cases, 15/15 check-level observations matched):** Seeded controls (`rep_02`, `rep_04`, `rep_05` `default_rng(42)`, `rep_07`, `rep_09`, `rep_11`, `rep_13`, `rep_17`, `rep_20` 4-check pipeline) and deterministic non-stochastic controls (`rep_15` `KFold(shuffle=False)`, `rep_18` `LinearRegression`, `rep_19` `StandardScaler`).
- **Cross-dimension isolation:** Running `reproducibility_checker.run(pset)` on all 20 cases produced 0 off-target false positives.

## 5. Rubric vs. Detector Consistency Audit

| Dimension | Rubric vs. Detector Alignment | Key Audit Finding |
|---|---|---|
| `missing_python_seed` | Consistent (on benchmark) | Detector checks `'import random' in source and 'random.' in source` and `random.seed(...)` anywhere in AST; `from random import shuffle` or `random.seed()` placed after `random.shuffle()` is not modeled. |
| `missing_numpy_seed` | Consistent (on benchmark) | Consistent on rep_03..rep_05 and rep_20 (supports both legacy np.random.seed and seeded np.random.default_rng(seed)); does not match `from numpy import random` or verify call ordering. |
| `missing_pytorch_seed` | Consistent (on benchmark) | Detector triggers on `'import torch' in source` when no `.manual_seed(...)` call exists in AST; matches rep_06, rep_07, rep_20. |
| `missing_random_state` | Consistent (on benchmark) | Matches rep_08..rep_15, rep_18, rep_19, rep_20 (including KFold shuffle=False negative control and LinearRegression/StandardScaler deterministic controls). Note: rubric mentions ShuffleSplit, ExtraTreesClassifier, MLPClassifier, MiniBatchKMeans, and LightGBM, which are not yet in NEEDS_RANDOM_STATE; also `random_state=None` satisfies `kw.arg == 'random_state'`. |
| `unpinned_dependencies` | **Gap identified** | GAP: rep_16/rep_17 test inline `# !pip install ...` commands per rubric, but reproducibility_checker.py only checks `requirements.txt` on disk when `project_dir` is supplied. Benchmark requires custom inline pip check; without it, rep_16 is a false negative (Recall 0.0000 on this dimension). |

## 6. Limitations

1. The benchmark contains only 20 synthetic cases.
2. The fully seeded control (`rep_20`) contributes four check-level observations.
3. Dependency pinning (`rep_16`, `rep_17`) uses a custom inline pip check, not `reproducibility_checker.py` (which only checks `requirements.txt` on disk when `project_dir` is passed).
4. Perfect scores on these cases do not establish real-world generalization (`eval/real_world_reproducibility/` remains unfrozen/unpopulated).
5. Detector behavior for patterns absent from the benchmark (e.g., `from random import shuffle`, `ShuffleSplit`, `MLPClassifier`, `random_state=None`, or seed placed after random call) remains unverified by these 20 cases.

## 7. Conclusion

All 23 scored check-level observations matched the frozen expected labels when using the benchmark's inline pip check (and 22/23 matched using `reproducibility_checker.run()` alone, with `rep_16_pip_install_unpinned` as the sole gap). The rubric and expected labels are consistent with detector behavior on all four seed/`random_state` dimensions, while dependency pinning highlights an explicit feature gap between inline `!pip install` rubric rules and disk-only `requirements.txt` checking.
