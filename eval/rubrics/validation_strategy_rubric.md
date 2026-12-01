# Labeling Rubric: Validation Strategy Mismatch

**Version**: 1.1  
**Last updated**: 2026-10-23  
**Changelog**: v1.1 — Clarified Scenario C (irrelevant timestamp) with explicit drop-before-split condition;
standardised imbalance threshold as < 10% minority class (primary) with < 5% as severe case;
added circular-evaluation prohibition; added adjudication note.

---

## Purpose
This document defines objective labeling rules for evaluating whether a dataset's train/test split
strategy is appropriate given its inherent schema signals. Labels must be assigned by a human
annotator based solely on direct code inspection; never derived from PipelineGuardian predictions.

---

## Anti-Circularity Requirement

> [!CAUTION]
> Ground-truth labels **must not** be derived from PipelineGuardian's own predictions. The detector
> is evaluated against these labels; using its output to determine expected labels creates circular
> evaluation, which invalidates any accuracy or F1 measurement.

---

## 1. Time-Series / Temporal Signals (`timestamp_columns`)

### Scenario A: Temporal Data + Random Split → INCORRECT
- **Condition**: Dataset contains temporal or time-series ordering (e.g. `timestamp`, `date`,
  `datetime`, `transaction_date`) that is **retained** as a feature or is correlated with the target.
- **Observed Split**: Standard random `train_test_split(..., shuffle=True)` or standard random `KFold`.
- **Ground Truth**: **INCORRECT** (`is_appropriate: false`). Random splitting across time causes
  temporal lookahead leakage, where future information leaks into the training set.

### Scenario B: Temporal Data + Temporal Split → ACCEPTABLE
- **Condition**: Dataset contains temporal columns that are retained or relevant.
- **Observed Split**: Chronological slice (e.g., `train = df[df['date'] < '2023-01-01']`) or
  `TimeSeriesSplit`.
- **Ground Truth**: **ACCEPTABLE** (`is_appropriate: true`).

### Scenario C: Timestamp Column Present but Irrelevant → ACCEPTABLE
- **Condition**: Dataset has a metadata timestamp (e.g. `created_at`) that is **explicitly
  dropped from the feature matrix before the split** (via `df.drop(columns=[...])` or equivalent),
  or is non-sequential and non-autocorrelated metadata that could not produce lookahead leakage
  even if retained (e.g. a static categorical created-at year for a user demographic task).
- **Observed Split**: Standard `train_test_split`.
- **Ground Truth**: **ACCEPTABLE** (`is_appropriate: true`).
- **Annotation note**: The key question is whether the timestamp column influences model predictions
  or could carry temporal ordering information into the split. If the column is dropped **before**
  constructing `X`, random splitting is valid because there is no temporal signal left in the feature
  set. If it is retained as a feature but is non-sequential metadata, document the rationale in
  `annotator_notes`.

**val_04 reference case** (`val_04_timestamp_irrelevant_metadata`):
The code explicitly drops `created_at` before creating `X`:
```python
X = df.drop(columns=['created_at', 'target'])
y = df['target']
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)
```
Expected label: **ACCEPTABLE** (`expected_is_appropriate: true`).  
Model prediction: INAPPROPRIATE (false positive).  
Reason this is a false positive: `created_at` is absent from the feature matrix; a random
split cannot leak future account-creation dates when that column is not used to construct
features or the target. The LLM ignored the explicit `drop(columns=['created_at', ...])` and
applied a blanket "timestamp → use temporal split" heuristic, which is incorrect under this
rubric's Scenario C definition. The expected label is preserved unchanged.

---

## 2. Grouped Entity Signals (`group_columns`)

### Scenario A: Grouped Entities + Random Split → INCORRECT
- **Condition**: Dataset contains multiple rows per entity/group (e.g. `patient_id`, `user_id`,
  `customer_id`, `group_id`).
- **Observed Split**: Standard row-wise random `train_test_split` or random `KFold`.
- **Ground Truth**: **INCORRECT** (`is_appropriate: false`). Row-level random splitting allows
  records from the same entity to appear in both training and test sets, causing overlap leakage.

### Scenario B: Grouped Entities + Group-Aware Split → ACCEPTABLE
- **Condition**: Dataset contains group columns.
- **Observed Split**: `GroupKFold`, `GroupShuffleSplit`, or explicit entity-level splitting
  (e.g., `train_users, test_users = ...`).
- **Ground Truth**: **ACCEPTABLE** (`is_appropriate: true`).

---

## 3. Class Imbalance Signals (`imbalance`)

### Imbalance Threshold Definition

**Primary threshold**: Minority class < **10%** of the dataset triggers the imbalance signal.  
**Severe case**: Minority class < **5%** is noted in `annotator_notes` as severe imbalance.

These thresholds apply uniformly across all benchmark cases. The ground-truth benchmark uses
this definition; do not apply a different threshold without updating both this rubric and the
benchmark ground_truth.json.

### Scenario A: Highly Imbalanced Target + Standard Unstratified Split → INCORRECT
- **Condition**: Target column exhibits class imbalance where the minority class is < 10% of the
  dataset (e.g. 1% fraud rate, 3% rare-event rate).
- **Observed Split**: Standard unstratified `train_test_split` or standard unstratified `KFold`.
- **Ground Truth**: **INCORRECT** (`is_appropriate: false`). Unstratified splits risk creating test
  folds with zero or near-zero instances of the minority class, undermining evaluation reliability.

### Scenario B: Imbalanced Target + Stratified Split → ACCEPTABLE
- **Condition**: Imbalanced target (minority class < 10%).
- **Observed Split**: `train_test_split(..., stratify=y)` or `StratifiedKFold`.
- **Ground Truth**: **ACCEPTABLE** (`is_appropriate: true`).

---

## 4. No Signals → Default ACCEPTABLE

- **Condition**: No timestamp columns, no group columns, and no class imbalance detected.
- **Observed Split**: Any standard split.
- **Ground Truth**: **ACCEPTABLE** (`is_appropriate: true`).
- **Implementation note**: The schema_inspector gate abstains from calling the LLM when no
  signals are detected. The benchmark records `abstained_gate: true` for these cases.

---

## 5. Adjudication and Disagreement Record

If annotators disagree on a case, the discrepancy must be documented here or in the case's
`annotator_notes` field rather than silently overriding a label to improve benchmark scores.
Changes to expected labels must state:
1. Which annotator held which label.
2. The resolution argument.
3. The date the change was made.

**Documented label changes in this rubric version**: None. The v1.0 → v1.1 updates clarified
definitions without changing any expected label in the benchmark.
