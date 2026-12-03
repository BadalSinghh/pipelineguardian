import type { AuditReport } from "../types/audit";

export interface RepoFixture {
  id: string;
  filename: string;
  label: string;
  scope: "production" | "research_only";
  shortNote: string;
  code: string;
  pairedCsvFilename?: string;
  pairedCsvContent?: string;
  pairedTargetCol?: string;
  expectedReport: AuditReport;
}

export const REPO_FIXTURES: RepoFixture[] = [
  {
    id: "01_scaler_leak",
    filename: "01_scaler_leak.py",
    label: "Preprocessing Leakage",
    scope: "production",
    shortNote: "eval/synthetic_notebooks/01_scaler_leak.py",
    code: `# Injected issue: scaler_fit_before_split
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split

df = pd.read_csv("data.csv")
X = df.drop(columns=["target"])
y = df["target"]

scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)  # LEAK: fit before split

X_train, X_test, y_train, y_test = train_test_split(X_scaled, y, test_size=0.2, random_state=42)`,
    expectedReport: {
      source_path: "01_scaler_leak.py",
      tools_run: ["leakage_detector", "reproducibility_checker"],
      tools_skipped: [
        "schema_inspector (no dataframe provided)",
        "validation_strategy_reviewer (schema_inspector did not run)",
      ],
      issues: [
        {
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
      ],
    },
  },
  {
    id: "07_missing_random_state",
    filename: "07_missing_random_state.py",
    label: "Missing Random State",
    scope: "production",
    shortNote: "eval/synthetic_notebooks/07_missing_random_state.py",
    code: `# Injected issue: missing_random_state
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier

df = pd.read_csv("data.csv")
X = df.drop(columns=["target"])
y = df["target"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)  # LEAK: no random_state

clf = RandomForestClassifier(n_estimators=100)  # LEAK: no random_state
clf.fit(X_train, y_train)`,
    expectedReport: {
      source_path: "07_missing_random_state.py",
      tools_run: ["leakage_detector", "reproducibility_checker"],
      tools_skipped: [
        "schema_inspector (no dataframe provided)",
        "validation_strategy_reviewer (schema_inspector did not run)",
      ],
      issues: [
        {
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
        {
          check_name: "missing_random_state",
          category: "reproducibility",
          source: "rule",
          severity: "medium",
          confidence: "deterministic",
          message:
            "'RandomForestClassifier(...)' on line 11 has no random_state — results won't be reproducible run to run.",
          evidence: "RandomForestClassifier(n_estimators=100)",
          line: 11,
          cell: null,
          suggested_fix: "Add an explicit random_state=<int> to 'RandomForestClassifier(...)'.",
        },
      ],
    },
  },
  {
    id: "12_group_leak_random_split",
    filename: "12_group_leak_random_split.py",
    label: "Group Split + CSV Signal",
    scope: "production",
    shortNote: "eval/synthetic_notebooks/12_group_leak_random_split.py + paired group CSV",
    code: `# True positive for validation_strategy_reviewer: group/ID column present
# (same customer has multiple rows), but code uses plain random split,
# so the same customer can appear in both train and test.
import pandas as pd
from sklearn.model_selection import train_test_split

df = pd.read_csv("data.csv")
X = df.drop(columns=["target"])
y = df["target"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)`,
    pairedCsvFilename: "customer_orders_sample.csv",
    pairedCsvContent: [
      "customer_id,order_total,tenure_months,target",
      "cust_101,42.5,14,0",
      "cust_101,88.0,15,1",
      "cust_102,19.2,3,0",
      "cust_102,24.1,4,0",
      "cust_103,130.0,22,1",
      "cust_103,95.4,23,1",
      "cust_104,12.0,1,0",
      "cust_104,18.5,2,0",
    ].join("\n"),
    pairedTargetCol: "target",
    expectedReport: {
      source_path: "12_group_leak_random_split.py",
      tools_run: [
        "leakage_detector",
        "reproducibility_checker",
        "schema_inspector",
        "validation_strategy_reviewer",
      ],
      tools_skipped: [],
      issues: [
        {
          check_name: "validation_strategy_mismatch",
          category: "validation_strategy",
          source: "llm_context",
          severity: "high",
          confidence: "inferred",
          message:
            "The dataset contains repeated 'customer_id' group identifiers across rows, but line 11 uses a plain random train_test_split(), allowing the same customer to appear in both train and test splits.",
          evidence:
            "schema signals — timestamp: [], group: ['customer_id'], imbalance: None",
          line: null,
          cell: null,
          suggested_fix:
            "Use GroupShuffleSplit or GroupKFold with groups=df['customer_id'] so all rows for a customer remain in a single split.",
        },
      ],
    },
  },
  {
    id: "10_all_clean_baseline",
    filename: "10_all_clean_baseline.py",
    label: "Clean Pipeline",
    scope: "production",
    shortNote: "eval/synthetic_notebooks/10_all_clean_baseline.py",
    code: `# Fully clean pipeline — should produce zero issues.
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier

df = pd.read_csv("data.csv")
X = df.drop(columns=["target"])
y = df["target"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

clf = RandomForestClassifier(n_estimators=100, random_state=42)
clf.fit(X_train_scaled, y_train)`,
    expectedReport: {
      source_path: "10_all_clean_baseline.py",
      tools_run: ["leakage_detector", "reproducibility_checker"],
      tools_skipped: [
        "schema_inspector (no dataframe provided)",
        "validation_strategy_reviewer (schema_inspector did not run)",
      ],
      issues: [],
    },
  },
];
