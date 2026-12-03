import type { DetectorSpec } from "../types/audit";

export const DETECTORS: DetectorSpec[] = [
  {
    id: "leakage_detector",
    module: "pipelineguardian/tools/leakage_detector.py",
    title: "Preprocessing Leakage Detector",
    category: "preprocessing",
    scope: "production",
    confidence: "deterministic",
    severity: "high",
    summary:
      "Deterministic Python AST traversal on execution-ordered notebook cells. Detects stateful preprocessing fitted before train/test splitting, full-dataset fillna statistics, and explicit target inclusion in feature lists.",
    checks: [
      {
        check_name: "scaler_fit_before_split",
        trigger:
          "Tracks assignments to 12 FIT_CLASSES (StandardScaler, MinMaxScaler, RobustScaler, Normalizer, LabelEncoder, OneHotEncoder, OrdinalEncoder, SimpleImputer, KNNImputer, TfidfVectorizer, CountVectorizer, PowerTransformer) and flags .fit() / .fit_transform() called on an earlier line than train_test_split().",
        limitation: "Uses line-number ordering without a full dataflow graph; requires train_test_split() in the source.",
      },
      {
        check_name: "fillna_uses_full_dataset_stat",
        trigger:
          "Flags df.fillna(df[...].mean()/median()/std()/min()/max()/mode()/sum()) executed prior to train_test_split().",
      },
      {
        check_name: "target_column_in_feature_list",
        trigger:
          "Detects the y-target column string literally present inside an explicit X = df[[...]] feature selection list (emitted under Category.OTHER).",
      },
    ],
    sampleIssue: {
      check_name: "scaler_fit_before_split",
      category: "preprocessing",
      source: "rule",
      severity: "high",
      confidence: "deterministic",
      message:
        "'scaler.fit_transform()' is called on line 11, before train_test_split() on line 13. Statistics from the test set leak into training.",
      evidence: "scaler.fit_transform(...) at line 11",
      line: 11,
      cell: null,
      suggested_fix:
        "Move 'scaler.fit(...)' to after train_test_split(), fit only on the training split, then use .transform() (not .fit_transform()) on test data.",
    },
  },
  {
    id: "reproducibility_checker",
    module: "pipelineguardian/tools/reproducibility_checker.py",
    title: "Reproducibility Checker",
    category: "reproducibility",
    scope: "production",
    confidence: "deterministic",
    severity: "medium",
    summary:
      "AST and source checks for stochastic ML calls missing random_state, unseeded RNGs across PyTorch, NumPy, and Python random, and unpinned requirements.txt files when --project-dir is supplied.",
    checks: [
      {
        check_name: "missing_random_state",
        trigger:
          "Flags train_test_split, RandomForest*, GradientBoosting*, XGB*, LogisticRegression, DecisionTree*, KMeans, shuffle, and KFold/StratifiedKFold when shuffle=True without random_state.",
      },
      {
        check_name: "missing_seed_torch",
        trigger: "Triggers when 'import torch' appears without any .manual_seed(...) AST call.",
      },
      {
        check_name: "missing_seed_numpy",
        trigger:
          "Triggers when np.random.* / numpy.random.* is used without np.random.seed() or np.random.default_rng(seed).",
      },
      {
        check_name: "missing_seed_python_random",
        trigger: "Triggers when Python's random module is imported and used without random.seed().",
      },
      {
        check_name: "missing_requirements_file / unpinned_requirements",
        trigger:
          "Checks requirements.txt for '==' version pins only when --project-dir is passed via CLI (skipped in FastAPI uploads where project_dir=None).",
        limitation: "Does not inspect inline notebook `# !pip install` directives.",
      },
    ],
    sampleIssue: {
      check_name: "missing_random_state",
      category: "reproducibility",
      source: "rule",
      severity: "medium",
      confidence: "deterministic",
      message:
        "'train_test_split(...)' on line 9 has no random_state — results won't be reproducible run to run.",
      evidence: "train_test_split(X, y, test_size=0.2)",
      line: 9,
      cell: null,
      suggested_fix: "Add an explicit random_state=<int> to 'train_test_split(...)'.",
    },
  },
  {
    id: "schema_inspector",
    module: "pipelineguardian/tools/schema_inspector.py",
    title: "Dataset Schema Inspector",
    category: "validation_strategy",
    scope: "production",
    confidence: "deterministic",
    severity: "low",
    summary:
      "Optional pandas signal extractor invoked when a CSV dataframe is attached. Emits structured SchemaSignals (never Issues directly) to gate whether validation_strategy_reviewer needs an LLM call.",
    checks: [
      {
        check_name: "timestamp_columns signal",
        trigger:
          "Detects datetime64 columns or columns matching date/time/timestamp/created/updated/ds where >80% of sampled rows parse via pd.to_datetime.",
      },
      {
        check_name: "group_columns signal",
        trigger:
          "Detects ID/group columns (id, user_id, customer_id, group, session, patient_id, subject_id) with uniqueness ratio < 0.98 (repeated rows per entity).",
      },
      {
        check_name: "imbalance signal",
        trigger:
          "Flags target_col when the minority class accounts for < 10% (IMBALANCE_THRESHOLD = 0.10) of non-null rows.",
      },
    ],
    sampleIssue: {
      check_name: "validation_strategy_mismatch",
      category: "validation_strategy",
      source: "llm_context",
      severity: "high",
      confidence: "inferred",
      message:
        "SchemaSignals detected repeated customer_id rows, but no group-aware splitter was applied before evaluation.",
      evidence: "schema signals — timestamp: [], group: ['customer_id'], imbalance: None",
      line: null,
      cell: null,
      suggested_fix: "Use GroupKFold or GroupShuffleSplit keyed by customer_id.",
    },
  },
  {
    id: "validation_strategy_reviewer",
    module: "pipelineguardian/tools/validation_strategy_reviewer.py",
    title: "Conditional Validation-Strategy Reviewer",
    category: "validation_strategy",
    scope: "production",
    confidence: "inferred",
    severity: "high",
    summary:
      "The single LLM reasoning component in the production path (qwen/qwen3.8-27b via Groq + LangChain structured output). Invoked ONLY when SchemaSignals.has_trigger is True.",
    checks: [
      {
        check_name: "validation_strategy_mismatch",
        trigger:
          "Evaluates whether the source code's split strategy (random vs. TimeSeriesSplit / GroupKFold / stratify=) aligns with detected timestamp, group, or class-imbalance signals.",
        limitation:
          "Achieved 10/11 (90.91%) on the curated validation benchmark; known false positive on val_04 when a timestamp column is dropped prior to feature construction.",
      },
    ],
    sampleIssue: {
      check_name: "validation_strategy_mismatch",
      category: "validation_strategy",
      source: "llm_context",
      severity: "high",
      confidence: "inferred",
      message:
        "Dataset contains repeated group column 'customer_id', but line 11 performs an ungrouped random train_test_split — entities can span train and test splits.",
      evidence: "schema signals — timestamp: [], group: ['customer_id'], imbalance: None",
      line: null,
      cell: null,
      suggested_fix:
        "Replace train_test_split with GroupShuffleSplit or GroupKFold passing groups=df['customer_id'].",
    },
  },
  {
    id: "overlap_detector",
    module: "pipelineguardian/tools/overlap_detector.py",
    title: "Data Overlap Detector",
    category: "overlap",
    scope: "research_only",
    confidence: "deterministic",
    severity: "high",
    summary:
      "Research-harness-only AST detector comparing training and evaluation variables for direct overlap and group-unaware splitting.",
    checks: [
      {
        check_name: "no_split_before_fit_eval",
        trigger:
          "Flags when a model calls .fit(X) and .score/.predict/.evaluate(X) on the identical variable with zero train_test_split/KFold/cross_val_score calls anywhere in the file.",
      },
      {
        check_name: "group_unaware_split",
        trigger:
          "Requires SchemaSignals.group_columns; flags train_test_split() lacking groups= when no GroupKFold/StratifiedGroupKFold exists.",
      },
    ],
    sampleIssue: {
      check_name: "no_split_before_fit_eval",
      category: "overlap",
      source: "rule",
      severity: "high",
      confidence: "deterministic",
      message:
        "'clf' is fit and evaluated on the same variable 'X' with no train_test_split/KFold call anywhere in the file — training and evaluation data overlap completely.",
      evidence: "clf.fit(X) ... clf.score(X)",
      line: 13,
      cell: null,
      suggested_fix:
        "Split the data with train_test_split() (or use cross-validation) before fitting, and evaluate only on the held-out portion.",
    },
  },
  {
    id: "multitest_detector",
    module: "pipelineguardian/tools/multitest_detector.py",
    title: "Multi-Test Evaluation Detector",
    category: "multi_test",
    scope: "research_only",
    confidence: "deterministic",
    severity: "high",
    summary:
      "Research-harness-only AST detector flagging repeated evaluation of multiple distinct models against the same held-out test variable.",
    checks: [
      {
        check_name: "repeated_test_evaluation",
        trigger:
          "Tracks test-half unpacked variables from train_test_split() (odd tuple indices) and flags when > 1 distinct model variable calls .score/.predict/.evaluate on that test variable.",
        limitation:
          "Docstring mentions a has_cv_selection guard that is not currently implemented in code (flagged in PROJECT_REVIEW.md §2.2).",
      },
    ],
    sampleIssue: {
      check_name: "repeated_test_evaluation",
      category: "multi_test",
      source: "rule",
      severity: "high",
      confidence: "deterministic",
      message:
        "'X_test' is evaluated against 2 different models (['clf1', 'clf2']) — the same held-out set is being used to pick among candidates.",
      evidence: "['clf1', 'clf2'] all called .score/.predict/.evaluate on 'X_test'",
      line: null,
      cell: null,
      suggested_fix:
        "Use cross_val_score/GridSearchCV for model selection, and reserve a separate, single final evaluation on the test set.",
    },
  },
];
