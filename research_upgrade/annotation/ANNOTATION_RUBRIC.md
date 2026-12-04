# Blind Annotation Rubric (Yang Corpus Sample)

Annotate each notebook independently using binary labels (`1` = leakage present, `0` = no leakage, `U` = unable to determine from static code) for each of the three categories below:

1. **Preprocessing Leakage (`pre`):** `1` if any data-dependent transformation (e.g., `StandardScaler`, `MinMaxScaler`, `SimpleImputer`, `LabelEncoder`, `TfidfVectorizer`, or `fillna(df.mean())`) is fit or computed on the full dataset before train/test splitting, or fit on test data. `0` if fit strictly on training data (or inside a `Pipeline` / CV loop) or if no preprocessing is present.
2. **Data Overlap Leakage (`overlap`):** `1` if training and evaluation partitions share identical rows, duplicate samples, or grouped entities (e.g., `fit(X)` and `score(X)` with no split, or random split on repeated entity IDs). `0` if partitions are disjoint.
3. **Multiple-Testing Leakage (`multi`):** `1` if the same held-out test variable is evaluated/scored repeatedly across multiple candidate models or hyperparameter configurations to select a winner without an independent final test set. `0` if cross-validation or a separate validation set is used for selection and the held-out test set is evaluated at most once.
