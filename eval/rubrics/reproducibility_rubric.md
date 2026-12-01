# Labeling Rubric: Reproducibility in ML Pipelines

**Version**: 1.1  
**Last updated**: 2026-10-23  
**Changelog**: v1.1 — Clarified `unpinned_dependencies` definition: absent `pip install` commands
are **not** treated as unpinned dependencies; added anti-circularity requirement;
added licence-verification requirement for provenance.

---

## Purpose
This document defines objective labeling rules for evaluating reproducibility issues in Python
machine learning code. Labels must be assigned by a human annotator based solely on direct code
inspection; never derived from PipelineGuardian predictions.

---

## Anti-Circularity Requirement

> [!CAUTION]
> Ground-truth labels **must not** be derived from PipelineGuardian's own predictions. The detector
> is evaluated against these labels; using its output to determine expected labels creates circular
> evaluation, which invalidates any accuracy or F1 measurement.

---

## 1. Missing Python Random Seed (`missing_python_seed`)

### Definition
Code imports or uses Python's standard `random` module for stochastic operations (e.g.,
`random.shuffle()`, `random.choice()`, `random.sample()`, `random.random()`) without calling
`random.seed(...)` prior to execution.

- **Positive (Issue Present)**: `random` is imported and used in data generation, splitting, or
  sampling, but `random.seed(...)` is never set.
- **Negative (No Issue)**: `random.seed(...)` is called prior to standard `random` module calls,
  or `random` is never used for stochastic operations.

---

## 2. Missing NumPy Random Seed (`missing_numpy_seed`)

### Definition
Code uses `numpy.random` functions (e.g., `np.random.rand()`, `np.random.choice()`,
`np.random.permutation()`, `np.random.default_rng()`) without initializing `np.random.seed(...)`
or setting a seed on `default_rng(seed)`.

- **Positive (Issue Present)**: `np.random` calls occur without explicit seed initialization.
- **Negative (No Issue)**: `np.random.seed(seed)` or `default_rng(seed)` is explicitly set
  prior to numpy random calls.

---

## 3. Missing PyTorch Seed (`missing_pytorch_seed`)

### Definition
Code imports and uses `torch` for neural network operations (e.g. initializations, dropout, data
loader shuffling) without setting `torch.manual_seed(...)` or setting seed on CUDA/backends.

- **Positive (Issue Present)**: `torch` tensors or neural network layers are created/trained
  without `torch.manual_seed(...)`.
- **Negative (No Issue)**: `torch.manual_seed(seed)` is called before model creation/training.

---

## 4. Missing Random State in Estimators/Splitters (`missing_random_state`)

### Definition
Code instantiates a stochastic estimator or splitter from `sklearn` (or `xgboost`/`lightgbm`)
that accepts a `random_state` parameter, but leaves `random_state` unassigned (defaulting to
`None`).

Examples of stochastic classes requiring `random_state`:
- `train_test_split`
- `KFold`, `StratifiedKFold`, `ShuffleSplit` (when `shuffle=True`)
- `RandomForestClassifier`, `RandomForestRegressor`
- `DecisionTreeClassifier`, `ExtraTreesClassifier`
- `KMeans`, `MiniBatchKMeans`
- `MLPClassifier`, `LogisticRegression` (when solver relies on random init or sampling)

- **Positive (Issue Present)**: A stochastic splitter or model is called/instantiated without
  setting `random_state`.
- **Negative (No Issue)**: `random_state=<int>` is explicitly specified, or the estimator is
  non-stochastic (e.g., `LinearRegression`, `StandardScaler`).

---

## 5. Missing / Unpinned Requirements (`unpinned_dependencies`)

### Definition

This check applies **only** when the notebook contains inline package installation commands
(`!pip install`, `%pip install`, or `subprocess` calls to install packages). It does **not**
apply to notebooks that simply `import` installed packages without any install command.

**Positive (Issue Present)**: The notebook contains an inline package installation command
(`!pip install pandas scikit-learn`) without explicit version pins (e.g., `==1.2.0`, `>=1.2,<2`).

**Negative (No Issue)**: One of the following holds:
  - Exact version pins are used (e.g., `!pip install scikit-learn==1.3.0`).
  - A lockfile or environment specification (e.g., `requirements.txt`) with pinned versions is
    referenced and supplied.
  - **No `pip install` commands appear in the notebook at all.** The absence of an install command
    does not automatically indicate that dependencies are unpinned; it means this check is not
    applicable to that notebook.

> [!IMPORTANT]
> **Absent `pip install` ≠ Unpinned dependency.** If a notebook does not contain any package
> installation commands, label `unpinned_dependencies` as **False** (no issue). The issue only
> arises when an installation command is present and omits version specifiers.

**Rationale**: Many notebooks assume a pre-configured environment (e.g., Kaggle kernels with
fixed package versions, or Docker images with a pinned requirements file). Penalising every
notebook that lacks inline installs would produce systematically false positives.

---

## 6. Licence and Provenance Verification

When annotating notebooks collected from external sources, annotators must verify:

1. **Actual licence**: Check the actual `LICENSE` file in the source repository (GitHub) or the
   source platform's terms (Kaggle: CC BY-SA 4.0). Do **not** assume all Kaggle notebooks share
   the same licence without verifying—check the kernel's page for any overriding terms.
2. **Provenance record**: The `provenance_log.csv` `license` field must reflect the verified SPDX
   identifier (e.g., `CC-BY-SA-4.0`, `MIT`, `Apache-2.0`).
3. **Attribution**: Notebooks under CC licences require attribution; include the original author
   and URL in `provenance_log.csv` `notes`.

---

## 7. Adjudication and Disagreement Record

If annotators disagree on a case, the discrepancy must be documented in `annotator_notes` or
appended to this rubric rather than silently overriding a label.

**Documented label changes in this rubric version**: None. The v1.0 → v1.1 updates clarified
definitions without changing any expected benchmark label.
