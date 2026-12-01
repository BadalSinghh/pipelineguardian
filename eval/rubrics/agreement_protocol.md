# Inter-Rater / Self-Agreement Protocol

**Version**: 1.1  
**Last updated**: 2026-10-23  
**Changelog**: v1.1 — Added independent-labeling, adjudication, exclusion, and missing-label
handling requirements; added anti-fabrication mandate; added corpus prerequisite.

---

## Overview
Ground-truth annotations must be reliable and reproducible. This document specifies the agreement
measurement protocol for ground-truth labeling.

---

## 0. Prerequisite: Labeled Corpus

Agreement calculations require at least one labeled corpus. Before running `compute_agreement.py`:

1. At least one annotator must have assigned non-null labels for a set of notebooks.
2. A 20% random subset of labeled notebooks must be identified for the agreement sample.
3. The annotator files (`ground_truth.json` and `annotator2_labels.json`) must share notebook IDs.

If these preconditions are not met, report agreement as **"Not Yet Executed (Pending Corpus
Population)"** and do not fabricate or estimate any numbers.

---

## 1. Primary Protocol: Independent Dual-Annotation

1. **Sampling**: A random 20% subset of notebooks in the benchmark corpus is selected for
   the agreement check. Record which IDs are in the sample before annotation begins.
2. **Independent Labeling**: Annotator 1 and Annotator 2 independently label the subset against
   [`eval/rubrics/reproducibility_rubric.md`](reproducibility_rubric.md) **without** inspecting
   each other's labels. Neither annotator may consult PipelineGuardian's predictions.
3. **No-Sharing Rule**: Labels must not be shared, discussed, or visible to the other annotator
   until both have finished independently.
4. **Adjudication**: After computing agreement, annotators compare labels and resolve disagreements:
   - For each disagreement, re-examine the notebook code.
   - Document the resolution argument in `annotator_notes`.
   - The adjudicated label, not the original, is used for the frozen corpus.
5. **Exclusions**: The following notebook IDs are excluded from the agreement count:
   - IDs present in only one annotation file (tracked as `excluded_ids_ann1_only` and
     `excluded_ids_ann2_only` in the `compute_agreement.py` output).
   - Notebook IDs for which both annotators recorded `null` for all sub-checks (no usable pair).
6. **Missing-Label Handling**: If one annotator assigned `null` for a specific sub-check while the
   other assigned a boolean, that sub-check pair is excluded from the agreement count for that
   notebook. The exclusion is not treated as disagreement.
7. **Metrics Reported**:
   - **Sample size**: number of notebooks in the agreement subset and number of matched IDs.
   - **Total label pairs**: total non-null paired sub-check values counted.
   - **Excluded IDs**: counts and reasons (missing from one file, or all-null labels).
   - **Percentage Agreement** (Po): number of agreeing pairs / total pairs.
   - **Cohen's Kappa (κ)**: corrects for chance agreement. Undefined when all labels are the same
     class (pe == 1.0); in this case κ is reported as 1.0 by convention with a `kappa_note`.
   - **Interpretation**: include sample-size caveat and class-imbalance note.

**Run command**:
```bash
python -m eval.compute_agreement \
    --ann1 eval/real_world_reproducibility/ground_truth.json \
    --ann2 eval/real_world_reproducibility/annotator2_labels.json \
    --output eval/real_world_reproducibility/agreement_results.json \
    --summary eval/real_world_reproducibility/agreement_summary.txt
```

---

## 2. Secondary Protocol (Fallback): Blind Self-Relabeling

If a second annotator is unavailable:

1. **Time Interval**: The primary annotator waits at least **48 hours** after completing initial
   labeling.
2. **Masked Re-annotation**: The primary annotator re-labels a masked random 20% subset without
   viewing previous annotations.
3. **Reporting**: The resulting agreement is explicitly reported as **"Blind Self-Relabeling
   Agreement"** (not inter-rater agreement) to maintain academic honesty.

---

## 3. Mandatory Anti-Fabrication Guideline

> [!CAUTION]
> Do NOT manufacture, estimate, or invent agreement numbers. If dual annotation or self-relabeling
> has not been executed, report agreement as **"Not Yet Executed (Pending Corpus Population)"**.
> Record the specific precondition that is unmet (missing corpus, missing second annotator file,
> etc.) and what exactly is needed to run the evaluation.

---

## 4. Required Annotator 2 File Schema

`annotator2_labels.json` must follow the same schema as `ground_truth.json`:

```json
{
  "description": "Annotator 2 labels for agreement check",
  "version": "1.0",
  "status": "UNFROZEN",
  "notebooks": {
    "<nb_id>": {
      "labels": {
        "missing_python_seed": true | false | null,
        "missing_numpy_seed": true | false | null,
        "missing_pytorch_seed": true | false | null,
        "missing_random_state": true | false | null,
        "unpinned_dependencies": true | false | null
      }
    },
    ...
  }
}
```

The `notebooks` keys must match the IDs used in `ground_truth.json`. `compute_agreement.py`
handles mismatched IDs gracefully (they appear in `excluded_ids_ann1_only` /
`excluded_ids_ann2_only`).

---

## 5. Output Artifacts

After running `compute_agreement.py`:

| File | Purpose |
|------|---------|
| `eval/real_world_reproducibility/agreement_results.json` | Machine-readable metrics |
| `eval/real_world_reproducibility/agreement_summary.txt` | Human-readable summary |

Both files are committed to the repository as evidence of agreement before corpus freeze.
