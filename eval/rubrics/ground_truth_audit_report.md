# Ground-Truth and Rubric Audit Report

**Prepared by**: Teammate 3  
**Date**: 2026-10-23  
**Branch**: `eval/validation-ground-truth`  
**Scope**: Validation-strategy benchmark, reproducibility benchmark, real-world corpus,
agreement infrastructure, and all rubric documents.

---

## 1. Audit Scope

Files reviewed:

| File | Status |
|------|--------|
| `eval/rubrics/validation_strategy_rubric.md` | ✅ Audited — v1.1 issued |
| `eval/rubrics/reproducibility_rubric.md` | ✅ Audited — v1.1 issued |
| `eval/rubrics/agreement_protocol.md` | ✅ Audited — v1.1 issued |
| `eval/validation_benchmark/ground_truth.json` | ✅ Audited — no changes needed |
| `eval/validation_benchmark/results_latest.json` | ✅ Metadata enhanced — predictions unchanged |
| `eval/real_world_reproducibility/ground_truth.json` | ✅ Audited — empty corpus, status documented |
| `eval/real_world_reproducibility/annotator2_labels.json` | ❌ Absent — agreement blocked |
| `eval/experiment_config.yaml` | ✅ Audited — UNFROZEN status preserved, findings documented |
| `eval/compute_agreement.py` | ✅ Audited — implementation correct |
| `eval/run_validation_benchmark.py` | ✅ Audited — implementation correct |
| `eval/ingest_real_world.py` | ✅ Audited (v3) — correct |

---

## 2. Validation-Strategy Benchmark Audit

### 2.1 Ground-Truth Completeness

All 11 cases in `eval/validation_benchmark/ground_truth.json` have:
- A defined `expected_is_appropriate` label (boolean).
- A `signal_type` matching the rubric scenario.
- A code snippet that directly justifies the label.
- A `notes` field explaining the rationale.

**Result**: ✅ Complete.

### 2.2 Label Consistency with Rubric

| Case ID | Signal | Expected | Rubric Scenario | Consistent? |
|---------|--------|----------|-----------------|-------------|
| val_01 | timestamp | false | §1 Scenario A (temporal + random) | ✅ |
| val_02 | timestamp | true | §1 Scenario B (temporal + temporal split) | ✅ |
| val_03 | timestamp | true | §1 Scenario B (TimeSeriesSplit) | ✅ |
| val_04 | timestamp | true | §1 Scenario C (timestamp dropped pre-split) | ✅ |
| val_05 | group | false | §2 Scenario A (group + random) | ✅ |
| val_06 | group | true | §2 Scenario B (GroupKFold) | ✅ |
| val_07 | group | true | §2 Scenario B (GroupShuffleSplit) | ✅ |
| val_08 | imbalance | false | §3 Scenario A (1% minority + unstratified) | ✅ |
| val_09 | imbalance | true | §3 Scenario B (stratify=y) | ✅ |
| val_10 | imbalance | true | §3 Scenario B (StratifiedKFold) | ✅ |
| val_11 | none | true | §4 (no signals → gated) | ✅ |

**Result**: All labels are consistent with the rubric definitions. No changes made.

### 2.3 val_04 False-Positive Analysis

**Case**: `val_04_timestamp_irrelevant_metadata`  
**Expected label**: `expected_is_appropriate: true` (ACCEPTABLE)  
**Model prediction**: `predicted_appropriate: false` (INAPPROPRIATE) — **false positive**

**Code evidence**:
```python
# Static user demographic prediction, created_at is just account creation metadata date
X = df.drop(columns=['created_at', 'target'])
y = df['target']
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)
```

**Why the expected label is correct**:  
The column `created_at` is explicitly removed from `X` via `df.drop(...)` before the split is
performed. Because the timestamp is not present in the feature matrix, there is no mechanism by
which temporal ordering can leak from training to test. Under Rubric §1 Scenario C (v1.1), a
timestamp that is dropped prior to feature construction does not require a temporal split. Random
splitting is valid.

**Why the model prediction is wrong**:  
The LLM applied a surface-level heuristic: "timestamp column detected in schema → must use
temporal split." It did not recognise that the `drop(columns=['created_at', ...])` line removes
the column from X before splitting. This is a known LLM limitation in code understanding.

**Decision**: Expected label preserved as `true`. This is a genuine false positive and a
legitimate finding about the detector's limitation. The label was **not** changed to improve
the score.

### 2.4 Anti-Circular Evaluation Check

The expected labels in `ground_truth.json` were hand-crafted from code inspection and rubric
definitions. The LLM was invoked only after expected labels were established. The results in
`results_latest.json` record model predictions against frozen expected labels. No circular
evaluation pattern is present.

**Result**: ✅ Clean.

---

## 3. Reproducibility Rubric Audit (v1.1)

### 3.1 Issues Found and Resolved

#### Issue 3.1.1: `unpinned_dependencies` definition ambiguous

**Problem (v1.0)**: The definition stated that code "lacks any environment/requirements
specification" is a positive case. This would produce false positives for notebooks that simply
`import` packages without any `pip install` command (the vast majority of well-maintained
notebooks).

**Resolution (v1.1)**: Clarified that `unpinned_dependencies` only applies when an inline
`pip install` command is present in the notebook. Absent install commands are NOT unpinned
dependencies — they are inapplicable. Added an `> [!IMPORTANT]` note: "Absent pip install
≠ Unpinned dependency."

**Impact**: No existing benchmark labels changed (the curated benchmark cases all contain
explicit pip install commands where this check applies).

#### Issue 3.1.2: Missing licence-verification requirement

**Problem**: The protocol assumed all Kaggle notebooks use CC BY-SA 4.0 without requiring
annotators to verify each notebook's actual licence.

**Resolution (v1.1)**: Added §6 "Licence and Provenance Verification" requiring annotators to
check the actual `LICENSE` file for GitHub notebooks and the kernel page for Kaggle notebooks.
Attribution requirements for CC licences documented.

### 3.2 No Label Changes

No existing expected labels in any benchmark were changed by this audit. All rubric changes
are definitional clarifications.

---

## 4. Agreement Protocol Audit (v1.1)

### 4.1 Issues Found and Resolved

**Problem (v1.0)**: The protocol lacked explicit rules for:
- Independent-labeling requirement (no sharing before both annotators finish).
- Adjudication procedure for disagreements.
- Exclusion criteria (IDs present in only one file, all-null label pairs).
- Missing-label handling (null on one side → exclude that pair, not disagreement).
- Required schema for `annotator2_labels.json`.

**Resolution (v1.1)**: All missing elements added in §§1-5. Protocol now fully specifies:
- No-sharing rule before independent annotation is complete.
- Adjudication: re-examine code, document resolution, use adjudicated label for frozen corpus.
- Exclusions: tracked in `excluded_ids_ann1_only` / `excluded_ids_ann2_only` fields.
- Missing-label handling: null pairs excluded from count, not treated as disagreement.
- Required schema for `annotator2_labels.json` with example.

---

## 5. Ground-Truth Freeze Status

### 5.1 Validation-Strategy Benchmark (`eval/validation_benchmark/`)

| Field | Value |
|-------|-------|
| Ground-truth file | `eval/validation_benchmark/ground_truth.json` |
| Version | 1.0 |
| Benchmark run | 2026-10-18T11:00:09Z |
| Freeze status | **EFFECTIVELY FROZEN** — labels established before LLM evaluation |
| Historical evidence | Git history shows `results_latest.json` created after `ground_truth.json` |
| Freeze commit hash | Cannot be verified from git log alone — see experiment_config.yaml |
| Circularity check | Clean — expected labels set before model predictions recorded |

### 5.2 Experiment Configuration (`eval/experiment_config.yaml`)

Current status: `experiment_status: UNFROZEN (Infrastructure Ready — Awaiting LLM Evaluation Runs)`

**Finding**: The `experiment_config.yaml` was written before the validation benchmark was run.
The benchmark has since been executed (2026-10-18). However, `git_commit_at_freeze` and
`freeze_date` remain `TBD` because not all checklist items are complete:

| Checklist Item | Status |
|----------------|--------|
| 1. All tests pass | ✅ 237/237 |
| 2. Issue schema verified | ✅ (per prior sessions) |
| 3. Synthetic benchmark (40 fixtures) passes | ✅ (pre-existing) |
| 4. Labeling rubrics frozen | ✅ v1.1 issued 2026-10-23 |
| 5. Curated benchmarks frozen | ✅ validation + reproducibility benchmarks in place |
| 6. Real-world corpus collected + dual-annotated | ❌ 0 notebooks collected |
| 7. Inter-rater agreement computed | ❌ Corpus not collected |
| 8. git_commit_at_freeze populated | ❌ Cannot be set until 6-7 complete |
| 9. experiment-frozen git tag applied | ❌ Prerequisite: items 6-8 |

**Decision**: `experiment_status` remains `UNFROZEN`. The historical freeze status is explicitly
**unverified** because the evidence (checklist items 6-8) is insufficient to declare the
experiment frozen. The commit hash will be recorded only when the full checklist is satisfied.

### 5.3 Real-World Corpus (`eval/real_world_reproducibility/`)

| Field | Value |
|-------|-------|
| Ground-truth file | `eval/real_world_reproducibility/ground_truth.json` |
| Notebook count | **0** — corpus not collected |
| Status | UNFROZEN — empty |
| Annotator 2 file | ABSENT |
| Agreement | NOT RUN |
| Freeze | BLOCKED — requires corpus, annotation, and agreement |

---

## 6. Schema Consistency Check

The validation-strategy benchmark uses `expected_is_appropriate` (boolean) in `ground_truth.json`
and `predicted_appropriate` (boolean) in `results_latest.json`. These are compatible; `run_validation_benchmark.py` maps between them correctly.

The reproducibility benchmark uses `labels` dict with per-subcheck booleans. `compute_agreement.py`
handles both the `notebooks` (real-world corpus format) and `test_cases` (curated benchmark format)
schemas. The schemas are compatible and the script handles both via `_extract_label_map()`.

**Result**: ✅ No schema inconsistency.

---

## 7. Resolved Issues Summary

| Issue | Resolution | File Changed |
|-------|------------|-------------|
| `unpinned_dependencies` applied to notebooks without pip install | Clarified definition: absent install commands → label False | `reproducibility_rubric.md` v1.1 |
| Imbalance threshold not standardised (two thresholds mentioned) | Standardised: <10% primary, <5% severe case noted | `validation_strategy_rubric.md` v1.1 |
| Licence verification not required per notebook | Added §6 with per-notebook verification requirement | `reproducibility_rubric.md` v1.1 |
| val_04 expected label undocumented in rubric | Added Scenario C clarification + val_04 reference case | `validation_strategy_rubric.md` v1.1 |
| Agreement protocol missing adjudication/exclusion rules | Added §1.3-1.6 | `agreement_protocol.md` v1.1 |
| Agreement protocol missing annotator2 schema | Added §4 | `agreement_protocol.md` v1.1 |
| results_latest.json missing provider, temperature, description | Added metadata fields | `results_latest.json` |
| No machine-readable agreement status file | Created `agreement_results.json` (NOT RUN status) | New file |
| No human-readable agreement status file | Created `agreement_summary.txt` | New file |
| Anti-circularity not documented in rubrics | Added to both rubrics | Both rubrics v1.1 |

---

## 8. Unresolved Limitations

| Limitation | Details |
|------------|---------|
| Real-world corpus not collected | 0 of 40–60 notebooks; manual collection required |
| Annotator 2 labels absent | `annotator2_labels.json` does not exist |
| Agreement not computed | Depends on corpus + annotator 2 |
| experiment_config freeze incomplete | Items 6-9 on checklist remain unchecked |
| prompt_hash unverifiable | Prompt text was not hashed at run time; recorded as unknown |
| Yang notebook corpus absent | External dataset, gitignored; evaluation conditions blocked |

---

## 9. Evidence File Paths

| Artifact | Path |
|----------|------|
| Validation strategy rubric (v1.1) | `eval/rubrics/validation_strategy_rubric.md` |
| Reproducibility rubric (v1.1) | `eval/rubrics/reproducibility_rubric.md` |
| Agreement protocol (v1.1) | `eval/rubrics/agreement_protocol.md` |
| Benchmark ground truth | `eval/validation_benchmark/ground_truth.json` |
| Benchmark results (enhanced) | `eval/validation_benchmark/results_latest.json` |
| Agreement status (NOT RUN) | `eval/real_world_reproducibility/agreement_results.json` |
| Agreement summary (NOT RUN) | `eval/real_world_reproducibility/agreement_summary.txt` |
| Real-world ground truth (empty) | `eval/real_world_reproducibility/ground_truth.json` |
| Collection protocol | `eval/real_world_reproducibility/COLLECTION_AND_LABELING_PROTOCOL.md` |
| Experiment config | `eval/experiment_config.yaml` |
| This report | `eval/rubrics/ground_truth_audit_report.md` |
