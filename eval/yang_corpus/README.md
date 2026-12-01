# Yang et al. Evaluation Corpus

## Status: `notebooks/` directory intentionally not committed

The `eval/yang_corpus/notebooks/` directory is listed in `.gitignore` and is
**not present in this repository**. This is by design for two reasons:

1. **Dataset redistribution**: The notebooks are derived from a public GitHub
   scrape collected by Yang et al. (2022) and are not redistributable under
   a known open licence via this repository.
2. **Repository size**: 100+ raw `.py` files would significantly bloat the
   repository history.

---

## What is committed

| Path | Description |
|------|-------------|
| `eval/yang_corpus/ground_truth/ground-truth.csv` | Original Yang et al. ground-truth labels (100 notebooks × PREPROCESSING / OVERLAP / MULTI_TEST) |
| `eval/yang_corpus/ground_truth/manual-labels.csv` | Supplementary manual annotation from the Yang study |
| `eval/yang_corpus/ground_truth/analysis-result.csv` | Prior analysis result from the Yang study |

The ground-truth CSVs are committed and version-controlled. They are the
external, human-labeled reference used by `eval/yang_eval.py`.

---

## How to reproduce the notebooks directory

The Yang et al. notebooks were originally collected from GitHub.
Run-manifest entries from 2026-09-14 (see `eval/run_manifest.jsonl`) confirm
that the notebooks were present locally at that time and that 9 LLM API calls
were made against files such as:

- `2021-09-05-nb_1244.ipynb`
- `2021-09-07-nb_949.ipynb`

The ground-truth CSV encodes the original notebook paths as:

```
GitHub-data/notebooks/<date>/nb_<id>.py
```

To reproduce the corpus:

1. Contact the Yang et al. study authors or access the original GitHub-data
   scrape referenced in their paper (Yang et al., 2022, "Subtle Bugs in
   Machine Learning Pipelines").
2. Match filenames to the `nb` column in `ground_truth/ground-truth.csv`.
3. Place the `.py` (or `.ipynb`) files into:
   ```
   eval/yang_corpus/notebooks/
   ```
4. Verify that `eval/yang_eval.py`'s `NOTEBOOKS_DIR` path resolves correctly.
5. Run:
   ```bash
   python -m eval.yang_eval --condition rule_only
   ```

The `notebooks/` directory, once populated, will be excluded from git
tracking by the existing `.gitignore` rule. Do not remove or override that rule.

---

## Why the LLM runs are incomplete

The `eval/run_manifest.jsonl` and `eval/yang_results_llm_only.json` show that
only a partial LLM evaluation was completed before the Yang notebooks were
removed from the working tree. Full results require:

1. Re-populating `notebooks/` as described above.
2. Running:
   ```bash
   python -m eval.yang_eval --condition llm_only --runs 3
   python -m eval.yang_eval --condition llm_with_context --runs 3
   python -m eval.yang_eval --condition hybrid --runs 3
   ```
3. Recording new manifest entries and comparing architectures with
   `eval/yang_eval.compare_architectures()`.
