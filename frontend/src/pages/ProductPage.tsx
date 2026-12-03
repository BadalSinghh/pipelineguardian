import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CommandBlock } from "../components/CommandBlock";
import { SectionHeader } from "../components/SectionHeader";

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Upload",
    desc: ".ipynb notebook (sorted by execution_count) or .py script, plus optional CSV.",
  },
  {
    num: "02",
    title: "Inspect",
    desc: "Parse Python AST and extract schema signals (timestamps, groups, <10% imbalance).",
  },
  {
    num: "03",
    title: "Reason",
    desc: "Deterministic rules always run; validation LLM fires only on SchemaSignals.has_trigger.",
  },
  {
    num: "04",
    title: "Report",
    desc: "Typed Issue findings with evidence, line/cell location, and concrete remediation.",
  },
];

export function ProductPage() {
  return (
    <div>
      <section className="section section--grid-bg" data-pipeline-stage="source">
        <div className="container stack" style={{ gap: "2rem" }}>
          <SectionHeader
            as="h1"
            index="PRODUCTION AUDITOR · CLI + FASTAPI"
            title="Static analysis and schema-gated review."
            description="Run locally in CI (exit 0 / 1 / 2), serve over FastAPI, or inspect in the Audit Playground."
          />

          <div className="grid-4">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.num}
                className="panel panel--interactive"
                style={{ display: "grid", gap: "0.5rem", alignContent: "start" }}
              >
                <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                  {step.num}
                </span>
                <h2 style={{ fontSize: "1.12rem", fontWeight: 600 }}>{step.title}</h2>
                <p style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", lineHeight: 1.55 }}>
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" data-pipeline-stage="inspect">
        <div className="container stack" style={{ gap: "1.5rem" }}>
          <SectionHeader
            index="INTERFACES"
            title="CLI & FastAPI contracts."
          />

          <div className="grid-2">
            <div className="panel" style={{ display: "grid", gap: "1rem", alignContent: "start" }}>
              <h3 style={{ fontSize: "1rem", fontWeight: 600 }}>CLI (pipelineguardian/cli.py)</h3>
              <CommandBlock
                label="Audit a notebook"
                command="python -m pipelineguardian.cli audit path/to/notebook.ipynb"
              />
              <CommandBlock
                label="Audit with CSV schema + project pins + JSON"
                command="python -m pipelineguardian.cli audit path/to/script.py --data data.csv --target churn --project-dir . --json"
              />
              <span className="mono" style={{ fontSize: "0.76rem", color: "var(--ink-muted)" }}>
                Exit codes: 0 clean · 1 high-severity issue · 2 execution error
              </span>
            </div>

            <div className="panel" style={{ display: "grid", gap: "1rem", alignContent: "start" }}>
              <h3 style={{ fontSize: "1rem", fontWeight: 600 }}>FastAPI (pipelineguardian/api.py)</h3>
              <CommandBlock
                label="Start API server"
                command="uvicorn pipelineguardian.api:app --reload"
              />
              <div className="panel--inset" style={{ padding: "0.9rem 1rem", display: "grid", gap: "0.45rem", fontSize: "0.84rem" }}>
                <div>
                  <code style={{ color: "var(--accent)" }}>GET /health</code>{" "}
                  <span style={{ color: "var(--ink-secondary)" }}>→ {`{"status": "ok"}`}</span>
                </div>
                <div>
                  <code style={{ color: "var(--accent)" }}>POST /audit</code>{" "}
                  <span style={{ color: "var(--ink-secondary)" }}>
                    <code>source_file</code>, optional <code>data_file</code>, optional{" "}
                    <code>target_col</code> → <code>AuditReport</code>
                  </span>
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                <Link to="/audit" className="btn btn--primary btn--sm">
                  <span>Open Audit Playground</span>
                  <ArrowRight size={14} className="btn__arrow" aria-hidden="true" />
                </Link>
                <Link to="/how-it-works" className="btn btn--secondary btn--sm">
                  Execution Trace
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
