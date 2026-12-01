# Teammate 3 Contribution Report — Validation Strategy, Ground Truth & Agreement

**Branch**: `eval/validation-ground-truth`  
**Role**: Teammate 3 — Validation Strategy, Ground Truth / Agreement, Public Notebook Reproducibility  
**Report updated**: 2026-10-23 (Session 3 — rubric audit, agreement status, benchmark metadata)

---

## Role and Objective

Teammate 3 owns the validation-strategy LLM reviewer, the ground-truth and annotation
infrastructure for both curated benchmarks and the real-world reproducibility corpus, the
inter-rater agreement protocol, and the Yang corpus evaluation pipeline.

---

## Session 1 — Original Implementation

| File | Type | Notes |
|------|------|-------|
| `pipelineguardian/llm_config.py` | Modified | Added `MODEL_CHANGE_LOG`; docstring clarified |
| `pipelineguardian/tools/validation_strategy_reviewer.py` | Modified | Fixed stale `build_default_llm()` docstring |
| `eval/ingest_real_world.py` | v2 | SHA-256, provenance CSV, dedup fix |
| `eval/real_world_reproducibility/COLLECTION_AND_LABELING_PROTOCOL.md` | New | Collection, annotation, agreement, freeze steps |
| `eval/yang_corpus/README.md` | New | Why notebooks/ is absent; reproduction instructions |
| `eval/validation_benchmark/results_latest.json` | New | Actual LLM benchmark run (2026-10-18) |
| `eval/run_validation_benchmark.py` | Modified | Pre-existing tracked change |
| `tests/test_validation_strategy_reviewer.py` | New | 27 tests, fully offline |
| `tests/test_compute_agreement.py` | New | 18 tests for agreement workflow |
| `tests/test_ingest_real_world.py` | New | 10 tests for ingest v2 |
| `tests/test_validation_benchmark.py` | New | 17 offline benchmark serialization tests |

Session 1 test count: **210 passed, 0 failed**

---

## Session 2 — Gap-Fill Pass

### Gap 1 — `compute_agreement.py`: missing output/summary flags and metadata

**Problems**: No way to persist results; excluded IDs not reported; no timestamp; pe==1.0 case undocumented in output.

**Fix applied**:
- Added `--output` flag → saves machine-readable JSON
- Added `--summary` flag → writes human-readable plain-text summary via `_write_summary()`
- Added to all result dicts: `computed_at`, `ann1_path`, `ann2_path`
- Added `excluded_ids_ann1_only` and `excluded_ids_ann2_only` lists
- Added `kappa_note` field (empty when kappa is defined; non-empty for pe==1.0 case)
- Improved module docstring documenting the full output JSON schema

**New tests** (`tests/test_compute_agreement.py`): +11 → 29 total

---

### Gap 2 — `ingest_real_world.py`: missing provenance fields and evaluation_status

**Fix applied** (v3):
- Added `commit_ref`, `repo_id`, `notes` to the provenance block
- Added `evaluation_status` field (null / "confirmed" / "no_issue" / "uncertain" / "unable")
- Auto-sets `evaluation_status = "unable"` when `parser_ok = False`
- Added `VALID_EVALUATION_STATUSES` constant and `validate_evaluation_status()` helper

**New tests** (`tests/test_ingest_real_world.py`): +19 → 29 total

---

### Gap 3 — Protocol and template documentation

**Fix applied**:
- `COLLECTION_AND_LABELING_PROTOCOL.md` (v2): added commit SHA capture commands,
  `evaluation_status` annotation table, updated agreement command with --output/--summary
- Created `eval/real_world_reproducibility/provenance_log.csv` template with extended schema

---

### Gap 4 — README stale references

**Fix applied**: Test count 112 → **237**; LLM model reference updated to `qwen/qwen3.8-27b`.

Session 2 test count: **237 passed, 0 failed**

---

## Session 3 — Rubric Audit, Agreement Status, Benchmark Metadata

### Task 3.1 — Inter-Rater Agreement Status

**Finding**: `eval/real_world_reproducibility/annotator2_labels.json` does not exist.
`eval/real_world_reproducibility/ground_truth.json` contains zero notebooks.

**Action**: Agreement computation was NOT run (no synthetic labels generated).

**Status recorded as**:
> `NOT RUN — REQUIRED SECOND-ANNOTATOR LABELS UNAVAILABLE`

**Outputs created**:
- `eval/real_world_reproducibility/agreement_results.json` — machine-readable NOT RUN status with
  blocking reasons and exact steps needed to run the evaluation.
- `eval/real_world_reproducibility/agreement_summary.txt` — human-readable equivalent.

**Agreement metrics**:
| Metric | Value |
|--------|-------|
| Ann1 notebook count | 0 (corpus empty) |
| Ann2 file | ABSENT |
| Matched IDs | 0 |
| Total label pairs | 0 |
| Percent agreement | NOT COMPUTED |
| Cohen's kappa | NOT COMPUTED |
| Interpretation | Cannot compute — corpus not collected, annotator 2 file absent |

---

### Task 3.2 — Rubric and Ground-Truth Audit

Audit performed against all rubric documents, benchmark ground-truth files, and results.
Full findings documented in `eval/rubrics/ground_truth_audit_report.md`.

#### Issues resolved:

**1. `unpinned_dependencies` definition (reproducibility_rubric.md v1.1)**

*Problem*: v1.0 definition implied that any notebook lacking an environment specification is a
positive case, producing false positives for notebooks that simply import packages without any
`!pip install` command.

*Fix*: Clarified that the check applies **only** when an inline install command is present.
Absent install commands → label False (not applicable). Added `> [!IMPORTANT]` callout.

**2. Imbalance threshold standardisation (validation_strategy_rubric.md v1.1)**

*Problem*: The rubric mentioned two thresholds (< 5% and < 10%) without saying which is primary.

*Fix*: Standardised as < 10% minority class (primary), < 5% noted as severe case. Both thresholds
documented with clear roles.

**3. Licence verification (reproducibility_rubric.md v1.1)**

*Problem*: The collection protocol assumed all Kaggle notebooks use CC BY-SA 4.0 without requiring
per-notebook verification.

*Fix*: Added §6 requiring annotators to verify the actual licence for each notebook. The blanket
assumption in `COLLECTION_AND_LABELING_PROTOCOL.md` was replaced with a per-notebook verification
requirement.

**4. Agreement protocol: missing adjudication/exclusion/schema rules (agreement_protocol.md v1.1)**

*Problem*: Protocol lacked independent-labeling no-sharing rule, adjudication steps, exclusion
criteria, missing-label handling, and annotator2 file schema.

*Fix*: All missing elements added in §§1-5 of the updated protocol.

**5. val_04 expected label documentation (validation_strategy_rubric.md v1.1)**

*Problem*: The rubric did not explicitly document why val_04 expected label is `true` and why the
model's prediction is a false positive.

*Fix*: Added Scenario C clarification with code snippet, val_04 reference case documentation, and
explanation of the model's error. Expected label preserved unchanged.

**6. Anti-circularity requirement not documented**

*Fix*: Added `> [!CAUTION]` anti-circularity requirement to both rubrics.

#### No label changes:
All expected labels in `eval/validation_benchmark/ground_truth.json` remain unchanged.
No rubric definitional change altered any benchmark expected label.

---

### Task 3.3 — Benchmark Metadata Enhancement

**Finding**: `results_latest.json` was missing several metadata fields required by the task spec.

**Action**: Enhanced `results_latest.json` with additional metadata fields. All original
predictions, timestamps (2026-10-18T11:00:09Z), and scores (10/11, 90.91%) are unchanged.

**Fields added**:
- `llm_provider: "groq"`
- `llm_temperature: 0`
- `prompt_hash: "unknown — prompt template not hashed at run time"`
- `benchmark_description`: clearly labels this as a "small handcrafted 11-case benchmark"
- `false_positive_analysis`: documents val_04 with code evidence and rubric rationale
- `confusion_matrix_note`: explains TP/FP/FN/TN definitions
- `metadata_notes`: documents when and why fields were added

---

### Task 3.4 — Ground-Truth Freeze Audit

**Validation-strategy benchmark**: Effectively frozen. Expected labels were established before
the LLM was evaluated. No circularity. Historical evidence: `results_latest.json` was created
after `ground_truth.json` in git history.

**Experiment config (experiment_config.yaml)**: Status remains `UNFROZEN`. Checklist items 6-9
remain unchecked (real-world corpus not collected, agreement not run, git commit hash unrecorded,
experiment-frozen tag not applied). The UNFROZEN status is preserved honestly — it was not
replaced with a fabricated freeze date.

**Real-world corpus**: UNFROZEN. Zero notebooks. Cannot be frozen.

---

## Inspection Findings Status (all sessions)

| Finding | Status |
|---------|--------|
| 1 — Model change without PROMPT_VERSION bump | ✅ `MODEL_CHANGE_LOG` added |
| 2 — Real-world ground truth empty | ⚠️ Framework v3 complete; corpus collection pending |
| 3 — `yang_corpus/notebooks/` missing | ✅ Documented; reproduction instructions in README.md |
| 4 — Agreement not executed | ⚠️ Tooling complete + tested; corpus needed; NOT RUN status documented |
| 5 — Missing `test_validation_strategy_reviewer.py` | ✅ 27 offline tests |
| 6 — `unpinned_dependencies` definition ambiguous | ✅ Clarified in rubric v1.1 |
| 7 — Imbalance thresholds inconsistent | ✅ Standardised in rubric v1.1 |
| 8 — Licence verification per-notebook missing | ✅ Added to rubric v1.1 and protocol |
| 9 — val_04 false positive not documented in rubric | ✅ Added Scenario C + code evidence |
| 10 — Agreement protocol incomplete | ✅ v1.1 with adjudication, exclusions, schema |
| 11 — Benchmark results missing metadata | ✅ llm_provider, temperature, description, FP analysis added |
| 12 — No machine-readable agreement status file | ✅ `agreement_results.json` created |
| 13 — No human-readable agreement summary | ✅ `agreement_summary.txt` created |
| 14 — No rubric audit report | ✅ `ground_truth_audit_report.md` created |

---

## Verification

### Targeted tests (Session 3)

```
python -m pytest tests/test_compute_agreement.py tests/test_validation_benchmark.py tests/test_ingest_real_world.py -q
72 passed in 2.55s
```

**Exit code**: 0

### Full test suite (Session 2, confirmed unchanged)

```
python -m pytest tests/ -q
237 passed, 10 warnings in 10.77s
```

**Exit code**: 0

10 warnings are pre-existing `DeprecationWarning` items from FastAPI/Starlette; unrelated to
this branch.

| Milestone | Tests |
|-----------|-------|
| Pre-Teammate 3 (baseline) | 155 |
| After Session 1 | 210 |
| After Session 2 | **237** |
| After Session 3 | **237** (no new tests needed — audit/doc pass) |

---

## Benchmark Execution Status

### Validation-strategy LLM benchmark (11 cases)

**Run**: 2026-10-18T11:00:09Z  
**Model**: `qwen/qwen3.8-27b` (via Groq), temperature=0  
**Prompt version**: v1  
**Result file**: `eval/validation_benchmark/results_latest.json`

| Metric | Value |
|--------|-------|
| Cases | 11 |
| Accuracy | 10/11 = **0.9091** |
| TP | 3 |
| FP | 1 |
| FN | 0 |
| TN | 7 |

> [!IMPORTANT]
> This is a **small handcrafted 11-case benchmark**. The 90.91% accuracy is not evidence of
> real-world generalization. It covers 11 controlled scenarios and should be interpreted as a
> development-time sanity check only.

**Case-level results**:

| ID | Signal | Expected | Predicted | Correct |
|----|--------|----------|-----------|---------|
| `val_01_time_series_random_split` | timestamp | ❌ | ❌ | ✅ |
| `val_02_time_series_temporal_split` | timestamp | ✅ | ✅ | ✅ |
| `val_03_time_series_split_class` | timestamp | ✅ | ✅ | ✅ |
| `val_04_timestamp_irrelevant_metadata` | timestamp | ✅ | ❌ | ❌ **FP** |
| `val_05_grouped_random_split` | group | ❌ | ❌ | ✅ |
| `val_06_grouped_groupkfold_split` | group | ✅ | ✅ | ✅ |
| `val_07_grouped_groupshufflesplit` | group | ✅ | ✅ | ✅ |
| `val_08_imbalanced_unstratified_split` | imbalance | ❌ | ❌ | ✅ |
| `val_09_imbalanced_stratified_split` | imbalance | ✅ | ✅ | ✅ |
| `val_10_imbalanced_stratifiedkfold` | imbalance | ✅ | ✅ | ✅ |
| `val_11_no_signals_standard_split` | none | ✅ | ✅ (gated) | ✅ |

**val_04 false-positive explanation**:

The code explicitly drops `created_at` before constructing the feature matrix:
```python
X = df.drop(columns=['created_at', 'target'])
y = df['target']
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)
```
Because `created_at` is absent from `X`, a random split cannot introduce temporal lookahead
leakage. Under Rubric §1 Scenario C (v1.1), this is ACCEPTABLE. The model applied a blanket
"timestamp column → must use temporal split" heuristic and ignored the explicit `drop()`. The
expected label (`true`) is preserved. This is a documented known limitation of the detector.

**Rerun blocker**: Groq API key required.

---

## Ground Truth and Agreement Status

| Item | Status |
|------|--------|
| Validation benchmark (11 cases) | ✅ Ground truth frozen and evaluated |
| Reproducibility benchmark (20 cases) | ✅ Frozen (pre-existing) |
| Real-world notebook corpus | ❌ **Empty — 0 of 40–60 notebooks collected** |
| Independent annotation | ❌ **Pending corpus population** |
| Annotator 2 labels | ❌ **`annotator2_labels.json` absent** |
| Inter-rater agreement (Cohen's kappa) | ❌ **NOT RUN — see agreement_results.json** |

**Formal status**: Agreement = "Not Yet Executed (Pending Corpus Population)"  
per `eval/rubrics/agreement_protocol.md §3`.

---

## Public Notebook Corpus Status

| Step | Status |
|------|--------|
| Ingestion script | ✅ v3: SHA-256, source_url, repo_id, commit_ref, license, notes |
| evaluation_status field | ✅ null / confirmed / no_issue / uncertain / unable |
| Agreement output | ✅ --output (JSON) + --summary (plain text) |
| Provenance log template | ✅ `provenance_log.csv` (extended schema) |
| Collection protocol | ✅ Updated (per-notebook licence verification, evaluation_status table) |
| Agreement status files | ✅ `agreement_results.json` + `agreement_summary.txt` (NOT RUN) |
| Notebooks collected | ❌ **0 of 40–60** |
| Notebooks annotated | ❌ **0 labeled** |
| Corpus frozen | ❌ Pending |

> [!CAUTION]
> 0 notebooks ingested. `ground_truth.json` remains `"notebooks": {}`.
> The framework is ready. The blocker is manual collection and annotation.
> See `COLLECTION_AND_LABELING_PROTOCOL.md` for exact steps.

---

## Yang Corpus Status

| Asset | Present | Notes |
|-------|---------|-------|
| `ground_truth/ground-truth.csv` | ✅ | 100-notebook Yang labels |
| `ground_truth/manual-labels.csv` | ✅ | Supplementary labels |
| `ground_truth/analysis-result.csv` | ✅ | Prior analysis |
| `notebooks/` | ❌ | Gitignored; external dataset |
| `yang_results_rule_only.json` | ✅ | rule_only completed (100 notebooks) |
| `yang_results_llm_only.json` | ✅ | Partial llm_only (notebooks removed) |
| `yang_corpus/README.md` | ✅ | Reproduction instructions |

`llm_only`, `llm_with_context`, `hybrid` conditions blocked by missing notebooks.

---

## Security Audit

| Check | Result |
|-------|--------|
| `.env` in `.gitignore` | ✅ Line 1: `.env` |
| `.env` tracked by git | ✅ Not tracked — `git ls-files .env` returns empty |
| API key in result JSON | ✅ `test_output_contains_no_api_key` passes |
| `provenance_log.csv` tracked | ✅ Template only; no real URLs |
| Secrets in this report | ✅ None printed |

---

## Remaining Manual Actions

| Action | Blocker | Owner |
|--------|---------|-------|
| Download 40–60 eligible public notebooks | Kaggle API / GitHub access | Human annotator |
| Run `eval/ingest_real_world.py` on collected corpus | Depends on corpus | Teammate 3 |
| Annotate labels + set evaluation_status | Ingested notebooks required | Human annotator |
| Create `annotator2_labels.json` (20% subset) | Independent second annotator | Second annotator |
| Execute inter-rater agreement | Labeled corpus + annotator2 file | Teammate 3 |
| Freeze real-world corpus + record commit | Annotation + agreement required | Teammate 3 |
| Set `git_commit_at_freeze` in experiment_config.yaml | Full checklist completion | Teammate 3 |
| Apply `experiment-frozen` git tag | All checklist items complete | Teammate 3 |
| Re-run validation benchmark | `GROQ_API_KEY` required | Teammate 3 |
| Re-populate `yang_corpus/notebooks/` | External dataset — contact Yang et al. | Teammate 3 |
| Push branch + open PR | Remote push authentication | You |

---

## Summary

| Category | Result |
|----------|--------|
| Sessions 1-2 findings resolved | 5 of 5 |
| Session 3 audit issues resolved | 9 |
| **Full test suite** | **237 passed, 0 failed** |
| Targeted tests | **72 passed, 0 failed** |
| LLM benchmark executed | ✅ `qwen/qwen3.8-27b`, 2026-10-18, real API |
| Benchmark accuracy | 10/11 = 0.9091 (1 FP on val_04) |
| val_04 expected label | ✅ Preserved (true — timestamp dropped pre-split) |
| Independent agreement | ❌ NOT RUN — annotator2 file absent, corpus empty |
| Notebooks ingested | 0 — manual collection required |
| Yang notebooks present | ❌ External dataset, gitignored |
| `.env` committed | ❌ Never |

---

## All Files Changed

| File | Sessions | Type | Key changes |
|------|----------|------|-------------|
| [`pipelineguardian/llm_config.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/pipelineguardian/llm_config.py) | 1 | Modified | MODEL_CHANGE_LOG |
| [`pipelineguardian/tools/validation_strategy_reviewer.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/pipelineguardian/tools/validation_strategy_reviewer.py) | 1 | Modified | Docstring fix |
| [`eval/ingest_real_world.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/ingest_real_world.py) | 1+2 | v3 | commit_ref, repo_id, notes, evaluation_status |
| [`eval/compute_agreement.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/compute_agreement.py) | 1+2 | Enhanced | --output, --summary, computed_at, excluded_ids, kappa_note |
| [`eval/run_validation_benchmark.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/run_validation_benchmark.py) | 1 | Modified | Pre-existing change |
| [`eval/rubrics/validation_strategy_rubric.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/rubrics/validation_strategy_rubric.md) | 3 | v1.1 | Scenario C clarification, imbalance threshold, val_04 FP, anti-circularity |
| [`eval/rubrics/reproducibility_rubric.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/rubrics/reproducibility_rubric.md) | 3 | v1.1 | unpinned_dependencies clarification, licence verification, anti-circularity |
| [`eval/rubrics/agreement_protocol.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/rubrics/agreement_protocol.md) | 3 | v1.1 | Independent labeling, adjudication, exclusions, schema, anti-fabrication |
| [`eval/rubrics/ground_truth_audit_report.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/rubrics/ground_truth_audit_report.md) | 3 | New | Full audit findings, freeze status, resolved/unresolved issues |
| [`eval/validation_benchmark/results_latest.json`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/validation_benchmark/results_latest.json) | 1+3 | Enhanced | Added provider, temp, description, FP analysis, metadata_notes |
| [`eval/real_world_reproducibility/COLLECTION_AND_LABELING_PROTOCOL.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/real_world_reproducibility/COLLECTION_AND_LABELING_PROTOCOL.md) | 1+2+3 | Updated | Per-notebook licence verification, status table updated |
| [`eval/real_world_reproducibility/provenance_log.csv`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/real_world_reproducibility/provenance_log.csv) | 2 | New | Extended schema template |
| [`eval/real_world_reproducibility/agreement_results.json`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/real_world_reproducibility/agreement_results.json) | 3 | New | Machine-readable NOT RUN status |
| [`eval/real_world_reproducibility/agreement_summary.txt`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/real_world_reproducibility/agreement_summary.txt) | 3 | New | Human-readable NOT RUN summary |
| [`eval/yang_corpus/README.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/eval/yang_corpus/README.md) | 1 | New | Reproduction instructions |
| [`README.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/README.md) | 2 | Modified | Test count 112→237; model name |
| [`tests/test_validation_strategy_reviewer.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tests/test_validation_strategy_reviewer.py) | 1 | New | 27 offline tests |
| [`tests/test_compute_agreement.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tests/test_compute_agreement.py) | 1+2 | New+Updated | 29 tests (18+11) |
| [`tests/test_ingest_real_world.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tests/test_ingest_real_world.py) | 1+2 | New+Updated | 29 tests (10+19) |
| [`tests/test_validation_benchmark.py`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tests/test_validation_benchmark.py) | 1 | New | 17 offline tests |
| [`teammate3_contribution_report.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/teammate3_contribution_report.md) | 1+2+3 | Updated | This file |
| [`tm3_inspection_report.md`](file:///c:/Users/aksha/Downloads/pipelineguardian-team/tm3_inspection_report.md) | Pre-existing | Read-only | Not modified |
