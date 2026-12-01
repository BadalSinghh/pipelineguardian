# Collection and Labeling Protocol — Real-World Reproducibility Benchmark

**Status**: PENDING CORPUS COLLECTION  
**Target size**: 40–60 public notebooks  
**Labels pending**: Human annotation required before any detector evaluation

---

## 1. Purpose

This document defines the step-by-step procedure for collecting, ingesting, and
annotating public ML notebooks for the real-world reproducibility benchmark.
No detector outputs should influence labels. Labels must be frozen before any
detector evaluation is run.

---

## 2. Eligibility Criteria

A candidate notebook is eligible if **all** of the following hold:

| Criterion | Requirement |
|-----------|-------------|
| Source | Kaggle public kernels (CC BY-SA 4.0) or GitHub repos with Apache 2.0 / MIT / CC0 license |
| Content | End-to-end ML pipeline: data load → preprocess → train → evaluate |
| Language | Python (.ipynb or .py) |
| Novel | NOT examined during any PipelineGuardian rule-development session |
| Parseable | `eval/ingest_real_world.py` must successfully parse the file (`parser_ok: true`) |
| Size | Source code ≤ 500 KB |

Exclude: notebooks whose only randomness comes from non-ML code (e.g., pure data
exploration), test scripts, utility helpers, or tutorials with no model training.

---

## 3. Collection Steps

### 3.1 Kaggle notebooks
1. Go to <https://www.kaggle.com/competitions> and select a completed tabular,
   NLP, or vision competition.
2. Filter public kernels: **Python** | **Notebook** | sorted by **Votes** desc.
3. Download the `.ipynb` file via the Kaggle API:
   ```bash
   kaggle kernels pull <owner>/<kernel-slug> -p raw_notebooks/
   ```
4. Record in `provenance_log.csv`:
   - `filename` — the downloaded `.ipynb` basename
   - `source_url` — full Kaggle kernel URL
   - `repo_id` — `owner/kernel-slug`
   - `commit_ref` — Kaggle kernel version number (visible in the URL)
   - `license` — verify on the kernel's page; Kaggle public kernels are typically `CC-BY-SA-4.0`
     but check the actual kernel page for any overriding terms before recording
   - `collected_at` — ISO-8601 UTC timestamp
   - `notes` — any limitations or caveats

### 3.2 GitHub notebooks
1. Search GitHub: `language:Jupyter Notebook sklearn OR torch stars:>20`
2. Confirm the repo has an explicit `LICENSE` file with Apache 2.0, MIT, or CC0.
3. Download the raw `.ipynb` file and record the commit SHA:
   ```bash
   # Example: get the current commit SHA first
   curl -s https://api.github.com/repos/<owner>/<repo>/commits/HEAD \
       | python -c "import sys,json; print(json.load(sys.stdin)['sha'])"
   # Then download the notebook at that commit
   curl -L https://raw.githubusercontent.com/<owner>/<repo>/<commit-sha>/path/to/notebook.ipynb \
       -o raw_notebooks/notebook.ipynb
   ```
4. Record in `provenance_log.csv`:
   - `filename` — basename of the downloaded file
   - `source_url` — raw GitHub URL at the specific commit
   - `repo_id` — `owner/repo`
   - `commit_ref` — the 40-character commit SHA recorded above
   - `license` — SPDX identifier from the repo LICENSE file (e.g. `MIT`, `Apache-2.0`)
   - `collected_at` — ISO-8601 UTC timestamp
   - `notes` — file path within repo, any caveats

### 3.3 Provenance log
Maintain `eval/real_world_reproducibility/provenance_log.csv` with columns:

```
filename, source_url, repo_id, commit_ref, license, collected_at, notes
```

`sha256` is computed by `ingest_real_world.py` automatically. Do not edit it
manually.

> [!IMPORTANT]
> Never invent, estimate, or omit provenance information. If `commit_ref` is
> unavailable (e.g. source has no version control), leave the field blank and
> record the limitation in `notes`. Do not fabricate a commit hash.

---

## 4. Ingestion

After downloading candidates to a local directory, run:

```bash
python -m eval.ingest_real_world \
    --input_dir raw_notebooks/ \
    --provenance_csv eval/real_world_reproducibility/provenance_log.csv
```

This will:
- Copy files to `eval/real_world_reproducibility/notebooks/`
- Compute SHA-256 hashes
- Populate `ground_truth.json` with null-label entries
- Record parser status (`parser_ok`)
- Set `evaluation_status` to `null` (parseable) or `"unable"` (parse failure)

Files that fail to parse are still ingested with `parser_ok: false` and
`evaluation_status: "unable"` so they can be audited, but they are excluded
from annotation.

---

## 5. Annotation

1. Open each notebook in `eval/real_world_reproducibility/notebooks/`.
2. Read `eval/rubrics/reproducibility_rubric.md` before starting.
3. For each notebook, assess each sub-check independently:

   | Sub-check | True if … |
   |-----------|-----------|
   | `missing_python_seed` | `random` used without `random.seed(...)` |
   | `missing_numpy_seed` | `np.random.*` used without `np.random.seed(...)` or `default_rng(seed)` |
   | `missing_pytorch_seed` | `torch` used without `torch.manual_seed(...)` |
   | `missing_random_state` | Stochastic sklearn/xgb/lgbm estimator missing `random_state=` |
   | `unpinned_dependencies` | Inline `pip install` without version pin |

4. Record your label by editing `ground_truth.json`:
   ```json
   "labels": {
     "missing_python_seed": true,
     "missing_numpy_seed": false,
     ...
   }
   ```
   Set `"labeled": true` when all five sub-checks have been assigned.

5. Set `evaluation_status` to one of these values:

   | Value | Meaning |
   |-------|---------|
   | `null` | Not yet annotated (default after ingestion) |
   | `"confirmed"` | Confirmed: at least one target issue is present |
   | `"no_issue"` | Confirmed: no target issues found |
   | `"uncertain"` | Insufficient evidence to assign a definitive label |
   | `"unable"` | Cannot be evaluated (parser failure, corrupted file, etc.) |

   > [!CAUTION]
   > Do NOT derive `evaluation_status` from PipelineGuardian's own predictions.
   > Labels must be human-assigned based on direct code inspection.

6. Do **not** run any PipelineGuardian detector before finalizing your labels.

---

## 6. Agreement Check

After initial annotation, follow `eval/rubrics/agreement_protocol.md`:

1. Select a random 20% subset of labeled notebooks.
2. A second annotator independently labels the same subset.
3. Run:
   ```bash
   python -m eval.compute_agreement \
       --ann1 eval/real_world_reproducibility/ground_truth.json \
       --ann2 eval/real_world_reproducibility/annotator2_labels.json \
       --output eval/real_world_reproducibility/agreement_results.json \
       --summary eval/real_world_reproducibility/agreement_summary.txt
   ```
4. Record the resulting Cohen's κ and % agreement in the contribution report.
5. Adjudicate disagreements before freezing the corpus.

If only one annotator is available, wait ≥48 h and perform blind self-relabeling.
Report the result explicitly as **blind self-relabeling**, not inter-rater agreement.

> [!CAUTION]
> Per `eval/rubrics/agreement_protocol.md §3`: Do NOT manufacture, estimate,
> or invent agreement numbers. If annotation has not been executed, report
> agreement as **"Not Yet Executed (Pending Corpus Population)"**.

---

## 7. Freezing

Once labeled and adjudicated:

1. Set `"status": "FROZEN"` in `ground_truth.json`.
2. Record the freeze commit hash in `eval/experiment_config.yaml`:
   ```yaml
   git_commit_at_freeze: "<git rev-parse HEAD>"
   freeze_date: "YYYY-MM-DD"
   ```
3. Apply the git tag:
   ```bash
   git tag -a experiment-frozen -m "Real-world corpus frozen"
   ```

Do NOT run detectors against this corpus before the freeze commit is recorded.

---

## 8. Current Status

| Step | Status |
|------|--------|
| Eligibility criteria defined | ✅ Complete |
| Ingestion script ready | ✅ Complete (`eval/ingest_real_world.py` v3) |
| Provenance tracking added | ✅ Complete (sha256, source_url, repo_id, commit_ref, license, notes) |
| evaluation_status field added | ✅ Complete (null / confirmed / no_issue / uncertain / unable) |
| Agreement script ready | ✅ Complete (`eval/compute_agreement.py` with --output / --summary) |
| Provenance log template | ✅ `eval/real_world_reproducibility/provenance_log.csv` |
| Rubrics finalised | ✅ v1.1 (reproducibility_rubric.md, agreement_protocol.md) |
| Licence verification procedure | ✅ Documented (per-notebook, not blanket assumption) |
| Agreement status file | ✅ `agreement_results.json` + `agreement_summary.txt` (NOT RUN status) |
| Ground-truth audit report | ✅ `eval/rubrics/ground_truth_audit_report.md` |
| Notebooks collected | ❌ **Pending — manual collection required** |
| Notebooks annotated | ❌ **Pending — human annotation required** |
| Agreement executed | ❌ **Pending — requires labeled corpus** |
| Corpus frozen | ❌ **Pending — requires annotation + agreement** |

No notebooks are currently in the corpus. The framework is in place; the
remaining blocker is manual collection and annotation.
