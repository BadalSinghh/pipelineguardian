import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CodeBlock } from "../components/CodeBlock";
import { SectionHeader } from "../components/SectionHeader";

const AGENT_BRANCH_SNIPPET = `issues += leakage_detector.run(pset)
tools_run.append("leakage_detector")

issues += reproducibility_checker.run(pset, project_dir)
tools_run.append("reproducibility_checker")

if df is not None:
    signals = schema_inspector.inspect(df, target_col)
    tools_run.append("schema_inspector")

    if signals.has_trigger:
        issues += validation_strategy_reviewer.review(pset, signals, llm=llm)
        tools_run.append("validation_strategy_reviewer")
    else:
        tools_skipped.append("validation_strategy_reviewer (no timestamp/group/imbalance signal found)")`;

const STEPS = [
  {
    step: "01",
    title: "Execution-Ordered Source Flattening",
    module: "pipelineguardian/tools/notebook_parser.py",
    detail:
      "For .ipynb notebooks, nbformat cells are sorted by execution_count (with unexecuted cells appended) and IPython magics/shell lines are commented out so Python's ast.parse() sees the actual execution sequence alongside a line_to_cell mapping.",
  },
  {
    step: "02",
    title: "Deterministic AST Rule Passes",
    module: "leakage_detector.py + reproducibility_checker.py",
    detail:
      "Every audit unconditionally runs deterministic AST checks for preprocessing leakage (scaler/encoder/imputer fit before split, full-dataset fillna stats, target in feature lists) and reproducibility gaps (missing random_state, unseeded torch/numpy/python random).",
  },
  {
    step: "03",
    title: "Optional Pandas Schema Signal Extraction",
    module: "pipelineguardian/tools/schema_inspector.py",
    detail:
      "When a CSV DataFrame is supplied, pandas checks for timestamp columns (>80% parseable), repeated group/ID columns (uniqueness < 0.98), and target imbalance (< 10%). Schema inspector emits signals only—never Issues directly.",
  },
  {
    step: "04",
    title: "Conditional LLM Validation-Strategy Gate",
    module: "pipelineguardian/tools/validation_strategy_reviewer.py",
    detail:
      "Only if signals.has_trigger is True does agent.py invoke qwen/qwen3.8-27b (Groq, temperature=0) via LangChain structured output (ValidationJudgment) to verify whether the code's split matches those dataset signals.",
  },
];

export function HowItWorksPage() {
  return (
    <section className="section" data-pipeline-stage="parse">
      <div className="container" style={{ display: "grid", gap: "2rem" }}>
        <SectionHeader
          as="h1"
          index="EXECUTION TRACE · pipelineguardian/agent.py"
          title="How an audit moves from notebook cells to typed evidence."
          description="PipelineGuardian replaces opaque prompt chains with deterministic static analysis first and a readable Python branch gate for conditional LLM reasoning."
        />

        <div className="grid-2">
          {STEPS.map((s) => (
            <article key={s.step} className="panel" style={{ display: "grid", gap: "0.6rem", alignContent: "start" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                <span className="mono" style={{ fontSize: "0.78rem", color: "var(--accent)", fontWeight: 600 }}>
                  STEP {s.step}
                </span>
                <code className="mono" style={{ fontSize: "0.73rem", color: "var(--ink-muted)" }}>
                  {s.module}
                </code>
              </div>
              <h2 style={{ fontSize: "1.06rem", fontWeight: 600 }}>{s.title}</h2>
              <p style={{ fontSize: "0.89rem", color: "var(--ink-secondary)", lineHeight: 1.58 }}>
                {s.detail}
              </p>
            </article>
          ))}
        </div>

        <div style={{ display: "grid", gap: "0.75rem" }}>
          <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>
            Orchestration Branch (pipelineguardian/agent.py)
          </h2>
          <CodeBlock
            code={AGENT_BRANCH_SNIPPET}
            filename="pipelineguardian/agent.py (lines 43-60)"
            highlightLine={11}
            highlightTone="medium"
          />
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", paddingTop: "0.35rem" }}>
            <Link to="/audit" className="btn btn--primary btn--sm">
              Test in Audit Playground
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link to="/findings" className="btn btn--secondary btn--sm">
              Browse Detector Catalog
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
