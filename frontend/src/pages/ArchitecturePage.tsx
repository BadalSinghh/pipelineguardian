import { useEffect, useState } from "react";
import { ArchitectureDiagram } from "../components/ArchitectureDiagram";
import { PipelineTraceBar } from "../components/PipelineBackground";
import { SectionHeader } from "../components/SectionHeader";
import { usePipeline } from "../context/PipelineContext";

const ARCH_NETWORK_STEPS = [
  { id: "source", label: "SOURCE" },
  { id: "parser", label: "PARSER" },
  { id: "signals", label: "AST · SCHEMA" },
  { id: "inspection", label: "INSPECTION" },
  { id: "reasoning", label: "RULE · LLM · CTX" },
  { id: "evidence", label: "EVIDENCE" },
  { id: "finding", label: "TYPED FINDING" },
] as const;

export function ArchitecturePage() {
  const [view, setView] = useState<"production" | "research">("production");
  const { setActiveStageOverride } = usePipeline();

  useEffect(() => {
    setActiveStageOverride(view === "production" ? "inspection" : "context");
  }, [view, setActiveStageOverride]);

  return (
    <section className="section">
      <div className="container stack" style={{ gap: "2rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem" }}>
          <SectionHeader
            as="h1"
            index="SYSTEM ARCHITECTURE"
            title="Production auditor vs. research harness."
            description="Hover or select any module to inspect its exact repository path and I/O contract."
          />

          <div className="tab-strip" role="tablist" aria-label="Architecture diagram selector" style={{ marginBottom: "1.5rem" }}>
            <button
              type="button"
              role="tab"
              aria-selected={view === "production"}
              className="tab-btn"
              onClick={() => setView("production")}
            >
              Production (agent.py)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "research"}
              className="tab-btn"
              onClick={() => setView("research")}
            >
              Research Harness (conditions.py)
            </button>
          </div>
        </div>

        <div
          className="panel--inset"
          style={{
            padding: "0.75rem 1.15rem",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <span className="mono" style={{ fontSize: "0.7rem", color: "var(--ink-muted)", letterSpacing: "0.1em" }}>
            NETWORK FLOW
          </span>
          <PipelineTraceBar
            steps={ARCH_NETWORK_STEPS}
            activeStepId={view === "production" ? "inspection" : "reasoning"}
            completedStepIds={["source", "parser", "signals"]}
            animated={false}
          />
        </div>

        <ArchitectureDiagram mode={view} />

        <div className="grid-2">
          <div className="panel" style={{ display: "grid", gap: "0.45rem" }}>
            <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
              PRODUCTION BRANCH (agent.py)
            </span>
            <p style={{ fontSize: "0.87rem", color: "var(--ink-secondary)" }}>
              <code>leakage_detector</code> and <code>reproducibility_checker</code> always run.{" "}
              <code>validation_strategy_reviewer</code> runs only when <code>signals.has_trigger</code>{" "}
              is true.
            </p>
          </div>

          <div className="panel" style={{ display: "grid", gap: "0.45rem" }}>
            <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
              RESEARCH HARNESS (conditions.py)
            </span>
            <p style={{ fontSize: "0.87rem", color: "var(--ink-secondary)" }}>
              Adds <code>overlap_detector</code> and <code>multitest_detector</code> for controlled
              and Yang-corpus benchmarks; isolated from production CLI/API.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
