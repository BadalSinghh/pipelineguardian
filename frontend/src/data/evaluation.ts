// All empirical evaluation values sourced directly from:
// - eval/phase10_common_evaluation.json
// - eval/phase10_full_benchmark_results.json
// - eval/statistical_results.json
// - eval/reproducibility_benchmark_results.json
// - eval/validation_benchmark/results_latest.json
// - eval/results.md & PROJECT_REVIEW.md

export interface CategoryMetrics {
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface ArchitectureEvalRow {
  id: "llm_with_context" | "llm_only" | "hybrid" | "rule_only";
  label: string;
  mechanism: string;
  macroF1: number;
  nCommon: number;
  nUnconstrained: number;
  macroF1Unconstrained: number;
  pre: CategoryMetrics;
  overlap: CategoryMetrics;
  multi: CategoryMetrics;
}

export const PHASE10_POPULATION = {
  rawCorpusTotal: 100,
  excludedAtCuration: 14,
  exclusionBreakdown: "13 AST syntax errors + 1 >28,000-char file (nb_1449.py)",
  manifestEligible: 86,
  commonScoredN: 62,
  deferredUnionCount: 24,
  deferredRunsTotal: 123,
  deferredPreflightITPM: 66,
  deferredRuntimeOTPM: 57,
  plannedRunsTotal: 860,
  successfulRunsTotal: 737,
  model: "qwen/qwen3.8-27b",
  provider: "Groq",
  temperature: 0,
  maxTokens: 1500,
  runsPerNotebook: 3,
  itpmLimit: 7000,
  otpmLimit: 1000,
  groundTruthPositivesN62: {
    pre: { pos: 16, neg: 46 },
    overlap: { pos: 4, neg: 58 },
    multi: { pos: 17, neg: 45 },
  },
} as const;

export const COMMON_EVALUATION_ROWS: ArchitectureEvalRow[] = [
  {
    id: "llm_with_context",
    label: "LLM + Context",
    mechanism: "Raw source + fact-only AST/schema NotebookContext (context_builder.py)",
    macroF1: 0.4944,
    nCommon: 62,
    nUnconstrained: 63,
    macroF1Unconstrained: 0.4982,
    pre: { tp: 16, fp: 11, fn: 0, tn: 35, precision: 0.5926, recall: 1.0, f1: 0.7442 },
    overlap: { tp: 0, fp: 4, fn: 4, tn: 54, precision: 0.0, recall: 0.0, f1: 0.0 },
    multi: { tp: 17, fp: 12, fn: 0, tn: 33, precision: 0.5862, recall: 1.0, f1: 0.7391 },
  },
  {
    id: "llm_only",
    label: "LLM Only",
    mechanism: "Zero-shot raw-source auditing via qwen/qwen3.8-27b",
    macroF1: 0.4411,
    nCommon: 62,
    nUnconstrained: 65,
    macroF1Unconstrained: 0.4548,
    pre: { tp: 16, fp: 13, fn: 0, tn: 33, precision: 0.5517, recall: 1.0, f1: 0.7111 },
    overlap: { tp: 0, fp: 6, fn: 4, tn: 52, precision: 0.0, recall: 0.0, f1: 0.0 },
    multi: { tp: 15, fp: 17, fn: 2, tn: 28, precision: 0.4688, recall: 0.8824, f1: 0.6122 },
  },
  {
    id: "hybrid",
    label: "Hybrid Router",
    mechanism: "Deterministic PRE/REPRO + rule & LLM escalation on OVERLAP/MULTI_TEST",
    macroF1: 0.4174,
    nCommon: 62,
    nUnconstrained: 74,
    macroF1Unconstrained: 0.4283,
    pre: { tp: 16, fp: 32, fn: 0, tn: 14, precision: 0.3333, recall: 1.0, f1: 0.5 },
    overlap: { tp: 1, fp: 15, fn: 3, tn: 43, precision: 0.0625, recall: 0.25, f1: 0.1 },
    multi: { tp: 15, fp: 14, fn: 2, tn: 31, precision: 0.5172, recall: 0.8824, f1: 0.6522 },
  },
  {
    id: "rule_only",
    label: "Rule Only",
    mechanism: "Deterministic AST & regex detectors (no LLM)",
    macroF1: 0.3757,
    nCommon: 62,
    nUnconstrained: 86,
    macroF1Unconstrained: 0.408,
    pre: { tp: 9, fp: 1, fn: 7, tn: 45, precision: 0.9, recall: 0.5625, f1: 0.6923 },
    overlap: { tp: 0, fp: 4, fn: 4, tn: 54, precision: 0.0, recall: 0.0, f1: 0.0 },
    multi: { tp: 5, fp: 1, fn: 12, tn: 44, precision: 0.8333, recall: 0.2941, f1: 0.4348 },
  },
];

export interface BootstrapPair {
  pair: string;
  observedDiff: number;
  ciLow: number;
  ciHigh: number;
  pValue: number;
  significantAlpha05: boolean;
}

export const BOOTSTRAP_MACRO_F1_PAIRS: BootstrapPair[] = [
  {
    pair: "llm_with_context − llm_only",
    observedDiff: 0.0533,
    ciLow: 0.0125,
    ciHigh: 0.1027,
    pValue: 0.0218,
    significantAlpha05: true,
  },
  {
    pair: "llm_with_context − rule_only",
    observedDiff: 0.1187,
    ciLow: -0.0043,
    ciHigh: 0.2523,
    pValue: 0.0722,
    significantAlpha05: false,
  },
  {
    pair: "llm_with_context − hybrid",
    observedDiff: 0.077,
    ciLow: -0.0135,
    ciHigh: 0.1541,
    pValue: 0.0726,
    significantAlpha05: false,
  },
  {
    pair: "llm_only − rule_only",
    observedDiff: 0.0654,
    ciLow: -0.0585,
    ciHigh: 0.2024,
    pValue: 0.3232,
    significantAlpha05: false,
  },
  {
    pair: "hybrid − rule_only",
    observedDiff: 0.0417,
    ciLow: -0.1063,
    ciHigh: 0.1975,
    pValue: 0.5902,
    significantAlpha05: false,
  },
  {
    pair: "hybrid − llm_only",
    observedDiff: -0.0237,
    ciLow: -0.0967,
    ciHigh: 0.0547,
    pValue: 0.5708,
    significantAlpha05: false,
  },
];

export interface McNemarRow {
  pair: string;
  category: "pre" | "overlap" | "multi";
  n01: number;
  n10: number;
  chi2cc: number;
  pRaw: number;
  pHolm15: number | null;
  pBh15: number | null;
  note: string;
}

export const MCNEMAR_HIGHLIGHTS: McNemarRow[] = [
  {
    pair: "llm_with_context vs. hybrid",
    category: "pre",
    n01: 0,
    n10: 21,
    chi2cc: 19.0476,
    pRaw: 0.0,
    pHolm15: 0.0,
    pBh15: 0.0,
    note: "Survives Holm-Bonferroni (driven by 32 hybrid pre FPs)",
  },
  {
    pair: "rule_only vs. hybrid",
    category: "pre",
    n01: 7,
    n10: 31,
    chi2cc: 13.9211,
    pRaw: 0.0001,
    pHolm15: 0.0016,
    pBh15: 0.0008,
    note: "Survives Holm-Bonferroni (driven by 32 hybrid pre FPs)",
  },
  {
    pair: "llm_only vs. hybrid",
    category: "pre",
    n01: 0,
    n10: 19,
    chi2cc: 17.0526,
    pRaw: 0.0,
    pHolm15: null,
    pBh15: null,
    note: "18-test family: p_Holm,18 = 0.0001 (survives correction)",
  },
  {
    pair: "llm_with_context vs. hybrid",
    category: "overlap",
    n01: 1,
    n10: 11,
    chi2cc: 6.75,
    pRaw: 0.0063,
    pHolm15: 0.0825,
    pBh15: 0.0238,
    note: "Survives BH-FDR only, not Holm-Bonferroni",
  },
  {
    pair: "llm_only vs. llm_with_context",
    category: "multi",
    n01: 8,
    n10: 1,
    chi2cc: 4.0,
    pRaw: 0.0391,
    pHolm15: 0.4297,
    pBh15: 0.1172,
    note: "Raw significance only; does NOT survive Holm or BH-FDR",
  },
];

export interface SubBenchmarkItem {
  id: string;
  name: string;
  artifact: string;
  scope: string;
  result: string;
  details: string;
  caveat: string;
}

export const SUB_BENCHMARKS: SubBenchmarkItem[] = [
  {
    id: "synthetic",
    name: "Synthetic Deterministic Fixtures",
    artifact: "eval/eval.py · eval/expected.json",
    scope: "40 controlled .py files (deterministic AST/regex checks)",
    result: "Precision = 1.0000 · Recall = 1.0000 · F1 = 1.0000 (TP=21, FP=0, FN=0)",
    details: "Tests scaler_fit_before_split, fillna_uses_full_dataset_stat, target_column_in_feature_list, reproducibility, overlap, and multitest.",
    caveat: "Controlled fixtures only — not evidence of real-world generalization. Fixture 39_multitest_clean_validation_test.py expects repeated_test_evaluation despite being a train/val/test split.",
  },
  {
    id: "reproducibility",
    name: "Curated Reproducibility Benchmark",
    artifact: "eval/reproducibility_benchmark_results.json",
    scope: "20 curated cases (23 scored observations; 8 pos / 15 neg)",
    result: "1.0000 F1 (with benchmark inline-pip check) · 0.9333 F1 (reproducibility_checker.py alone, TP=7, FN=1)",
    details: "Covers missing_python_seed, missing_numpy_seed, missing_pytorch_seed, missing_random_state, and unpinned_dependencies.",
    caveat: "reproducibility_checker.py inspects requirements.txt only when --project-dir is supplied; it does not inspect inline `# !pip install` commands (rep_16 false negative).",
  },
  {
    id: "validation_strategy",
    name: "Curated Validation Strategy Benchmark",
    artifact: "eval/validation_benchmark/results_latest.json",
    scope: "11 handcrafted cases (timestamp, group, imbalance, no-signal)",
    result: "90.91% accuracy (10/11: TP=3, FP=1, FN=0, TN=7) · qwen/qwen3.8-27b",
    details: "Correctly catches time-series random split, patient_id random split, and unstratified 1% fraud split; val_11 abstained by schema gate.",
    caveat: "val_04_timestamp_irrelevant_metadata is a false positive: LLM flagged a random split even though created_at was explicitly dropped before X. prompt_hash was not recorded at run time.",
  },
  {
    id: "real_world_agreement",
    name: "Real-World Reproducibility & Inter-Rater Agreement",
    artifact: "eval/real_world_reproducibility/agreement_results.json",
    scope: "0 notebooks collected",
    result: "NOT RUN (Cohen's kappa not computed)",
    details: "Ingestion and agreement scripts exist, but dual-annotated public corpus collection has not been completed.",
    caveat: "Because this benchmark is uncollected, eval/experiment_config.yaml remains UNFROZEN (git_commit_at_freeze: \"TBD\").",
  },
  {
    id: "learned_detector",
    name: "Exploratory Learned Preprocessing Detectors",
    artifact: "eval/learned_detector/README.md · yang_scored_evaluation_v2.json",
    scope: "Isolated RF, Logistic Regression, Plain-PyTorch GIN (57 Yang notebooks, pre only)",
    result: "Main v2 RF F1 = 0.0000 (TP=0, FN=18) · Unmerged v3 RF F1 = 0.5641 vs rule_only 0.6667",
    details: "Main v2 collapsed on Yang due to TF-IDF shortcuts (tfidf_leakage 0/57). GIN reached 0.8505 synthetic F1 but was never evaluated on Yang.",
    caveat: "Explicitly isolated and NOT integrated into production CLI/API or the 4-architecture research comparison.",
  },
];

export const DOCUMENTED_LIMITATIONS = [
  {
    title: "Controlled Fixtures Do Not Prove Real-World Generalization",
    detail: "Synthetic deterministic fixtures achieve P=1.0, R=1.0, F1=1.0 (TP=21, FP=0, FN=0), whereas on real Yang et al. notebooks (N=62) deterministic rule_only reaches Macro-F1 = 0.3757 (pre recall 0.5625, multi recall 0.2941).",
  },
  {
    title: "Hybrid Architecture False-Positive Defect (32 pre FPs)",
    detail: "On N=62, hybrid emitted pre=True on 48/62 notebooks (Precision 0.3333, 32 FPs) because neither llm_context_auditor.run() nor hybrid_router.run_hybrid() filtered findings to categories_only=[OVERLAP, MULTI_TEST], while _build_prompt() still exposed fit_transform_call_sites and 'preprocessing' in the schema footer.",
  },
  {
    title: "Non-Random Length Exclusion Under Groq Rate Limits (86 -> 62)",
    detail: "24 of 86 manifest-eligible notebooks (27.9%) were deferred due to Groq on-demand limits (7,000 ITPM preflight cap: 66 runs; 1,000 OTPM HTTP 429: 57 runs). Results strictly apply to notebooks fitting within those bounds.",
  },
  {
    title: "Experiment Config Remains UNFROZEN & Agreement Not Run",
    detail: "eval/experiment_config.yaml is UNFROZEN because eval/real_world_reproducibility/agreement_results.json has 0 collected notebooks and Cohen's kappa is NOT RUN.",
  },
  {
    title: "Unlogged API Token Telemetry",
    detail: "eval/phase10_llm_call_log.jsonl does not log actual Groq prompt or completion token counts, so exact token-cost comparisons across architectures cannot be claimed.",
  },
  {
    title: "Missing Production Dependencies & Known Prototype QA Items",
    detail: "scipy (needed by statistical evaluation) and httpx (needed by FastAPI TestClient tests) are not pinned in requirements.txt. api.py passes project_dir=None (so requirements.txt pin checks skip on API uploads) and does not yet wrap NotJSONError/Groq runtime failures into 400/422/502 responses.",
  },
] as const;
