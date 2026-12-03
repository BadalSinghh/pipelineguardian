import { useState } from "react";
import { CommandBlock } from "../components/CommandBlock";
import { SectionHeader } from "../components/SectionHeader";
import { REPO_INFO } from "../data/siteContent";

interface DocSection {
  num: string;
  id: string;
  title: string;
}

const DOC_SECTIONS: DocSection[] = [
  { num: "01", id: "getting-started", title: "Getting Started" },
  { num: "02", id: "cli", title: "CLI" },
  { num: "03", id: "api", title: "API" },
  { num: "04", id: "audit-workflow", title: "Audit Workflow" },
  { num: "05", id: "detectors", title: "Detectors" },
  { num: "06", id: "issue-schema", title: "Issue Schema" },
  { num: "07", id: "research", title: "Research" },
  { num: "08", id: "evaluation", title: "Evaluation" },
  { num: "09", id: "configuration", title: "Configuration" },
  { num: "10", id: "limitations", title: "Limitations" },
];

export function DocsPage() {
  const [activeId, setActiveId] = useState(DOC_SECTIONS[0].id);

  const jumpTo = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="section">
      <div className="container stack" style={{ gap: "2rem" }}>
        <SectionHeader
          as="h1"
          index="PIPELINEGUARDIAN DOCS"
          title="Technical Reference."
          description="Concise operational specs extracted directly from the repository."
        />

        {/* Mobile collapsible docs navigation */}
        <details className="docs-mobile-nav">
          <summary className="mono" style={{ fontSize: "0.78rem", cursor: "pointer" }}>
            Docs Sections ({DOC_SECTIONS.length})
          </summary>
          <div style={{ display: "grid", gap: "0.25rem", marginTop: "0.6rem" }}>
            {DOC_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                className="docs-nav-btn"
                aria-current={activeId === sec.id ? "true" : undefined}
                onClick={() => jumpTo(sec.id)}
              >
                <span className="mono" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>
                  {sec.num}
                </span>
                <span>{sec.title}</span>
              </button>
            ))}
          </div>
        </details>

        <div className="docs-shell">
          {/* Left sidebar */}
          <aside className="docs-sidebar" aria-label="Documentation sections">
            {DOC_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                className="docs-nav-btn"
                aria-current={activeId === sec.id ? "true" : undefined}
                onClick={() => jumpTo(sec.id)}
              >
                <span className="mono" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>
                  {sec.num}
                </span>
                <span>{sec.title}</span>
              </button>
            ))}
          </aside>

          {/* Center concise technical sections */}
          <div className="stack" style={{ gap: "1.25rem" }}>
            <article id="getting-started" className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                01 · GETTING STARTED
              </span>
              <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>Installation</h2>
              <p className="prose" style={{ fontSize: "0.89rem" }}>
                Install pinned dependencies and supply <code>GROQ_API_KEY</code> in <code>.env</code>{" "}
                for conditional validation-strategy review.
              </p>
              <CommandBlock command="pip install -r requirements.txt" />
              <details className="docs-details">
                <summary>Dependency notes</summary>
                <p style={{ marginTop: "0.5rem" }}>
                  <code>scipy</code> (used by <code>eval/run_statistical_evaluation.py</code>) and{" "}
                  <code>httpx</code> (used by FastAPI <code>TestClient</code> in{" "}
                  <code>tests/test_api.py</code>) are not pinned in <code>requirements.txt</code>.
                </p>
              </details>
            </article>

            <article id="cli" className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                02 · CLI
              </span>
              <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>Command-Line Auditor</h2>
              <p className="prose" style={{ fontSize: "0.89rem" }}>
                Audits <code>.ipynb</code> or <code>.py</code> files locally with deterministic CI exit
                codes.
              </p>
              <CommandBlock command="python -m pipelineguardian.cli audit path/to/notebook.ipynb --data data.csv --target churn --json" />
              <div className="panel--inset mono" style={{ padding: "0.75rem 0.95rem", fontSize: "0.78rem", color: "var(--ink-secondary)" }}>
                exit 0: clean · exit 1: ≥1 high issue · exit 2: execution error
              </div>
              <details className="docs-details">
                <summary>Project directory pinning check</summary>
                <p style={{ marginTop: "0.5rem" }}>
                  Pass <code>--project-dir .</code> to enable <code>requirements.txt</code> version-pin
                  inspection in <code>reproducibility_checker.py</code>.
                </p>
              </details>
            </article>

            <article id="api" className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                03 · API
              </span>
              <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>FastAPI Service</h2>
              <p className="prose" style={{ fontSize: "0.89rem" }}>
                Exposes <code>GET /health</code> and <code>POST /audit</code> returning{" "}
                <code>AuditReport</code> JSON.
              </p>
              <CommandBlock command="uvicorn pipelineguardian.api:app --reload" />
              <div className="panel--inset mono" style={{ padding: "0.75rem 0.95rem", fontSize: "0.78rem", color: "var(--ink-secondary)" }}>
                POST /audit → source_file (.ipynb/.py), optional data_file (.csv), optional target_col
              </div>
            </article>

            <article id="audit-workflow" className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                04 · AUDIT WORKFLOW
              </span>
              <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>Orchestration Branch</h2>
              <p className="prose" style={{ fontSize: "0.89rem" }}>
                Deterministic AST checks always run; <code>validation_strategy_reviewer</code> executes
                only if <code>SchemaSignals.has_trigger</code> is true.
              </p>
              <div className="panel--inset mono" style={{ padding: "0.75rem 0.95rem", fontSize: "0.78rem", color: "var(--ink-secondary)" }}>
                notebook_parser → leakage + reproducibility → schema_inspector → if has_trigger: qwen3.8-27b
              </div>
            </article>

            <article id="detectors" className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                05 · DETECTORS
              </span>
              <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>Production vs. Research Checks</h2>
              <p className="prose" style={{ fontSize: "0.89rem" }}>
                Production: <code>leakage_detector</code>, <code>reproducibility_checker</code>,{" "}
                <code>schema_inspector</code>, <code>validation_strategy_reviewer</code>.
              </p>
              <details className="docs-details">
                <summary>Research-harness-only checks</summary>
                <p style={{ marginTop: "0.5rem" }}>
                  <code>overlap_detector.py</code> (<code>no_split_before_fit_eval</code>,{" "}
                  <code>group_unaware_split</code>) and <code>multitest_detector.py</code> (
                  <code>repeated_test_evaluation</code>) run only in <code>conditions.py</code>.
                </p>
              </details>
            </article>

            <article id="issue-schema" className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                06 · ISSUE SCHEMA
              </span>
              <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>Typed Output Model</h2>
              <p className="prose" style={{ fontSize: "0.89rem" }}>
                Defined in <code>pipelineguardian/models.py</code>; omits aggregate numerical quality
                scores by design.
              </p>
              <div className="panel--inset mono" style={{ padding: "0.75rem 0.95rem", fontSize: "0.78rem", color: "var(--ink-secondary)" }}>
                check_name · category · source · severity · confidence · message · evidence · line · cell · suggested_fix
              </div>
            </article>

            <article id="research" className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                07 · RESEARCH HARNESS
              </span>
              <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>Four Experimental Conditions</h2>
              <p className="prose" style={{ fontSize: "0.89rem" }}>
                <code>conditions.py</code> compares <code>rule_only</code>, <code>llm_only</code>,{" "}
                <code>llm_with_context</code>, and <code>hybrid</code>.
              </p>
              <details className="docs-details">
                <summary>Fact-only context isolation</summary>
                <p style={{ marginTop: "0.5rem" }}>
                  <code>context_builder.py</code> extracts raw AST line sites into{" "}
                  <code>NotebookContext</code> without importing rule detectors (enforced by{" "}
                  <code>tests/test_context_builder_no_rule_import.py</code>).
                </p>
              </details>
            </article>

            <article id="evaluation" className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                08 · EVALUATION
              </span>
              <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>Fixtures &amp; Test Suite</h2>
              <CommandBlock command="python -m eval.eval" />
              <CommandBlock command="pytest tests/ --ignore=tests/test_statistics_reproducibility.py -v" />
            </article>

            <article id="configuration" className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                09 · CONFIGURATION
              </span>
              <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>Model &amp; Prompt Versioning</h2>
              <div className="panel--inset mono" style={{ padding: "0.75rem 0.95rem", fontSize: "0.78rem", color: "var(--ink-secondary)" }}>
                model: qwen/qwen3.8-27b · provider: groq · temp: 0 · max_tokens: 1500 · K: 3
              </div>
              <details className="docs-details">
                <summary>Freeze status</summary>
                <p style={{ marginTop: "0.5rem" }}>
                  <code>eval/experiment_config.yaml</code> mirrors <code>llm_config.py</code> and
                  remains <code>UNFROZEN</code> until real-world inter-rater agreement is collected.
                </p>
              </details>
            </article>

            <article id="limitations" className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                10 · LIMITATIONS
              </span>
              <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>Known Constraints</h2>
              <p className="prose" style={{ fontSize: "0.89rem" }}>
                24/86 Yang notebooks deferred under Groq 7k ITPM / 1k OTPM; 32 <code>hybrid</code>{" "}
                preprocessing FPs from unfiltered <code>categories_only</code>; 0 notebooks in{" "}
                <code>eval/real_world_reproducibility/</code>.
              </p>
            </article>
          </div>

          {/* Right page context rail */}
          <aside className="docs-context-rail" aria-label="On this page">
            <span className="mono" style={{ fontSize: "0.69rem", color: "var(--accent)", letterSpacing: "0.1em" }}>
              ON THIS PAGE
            </span>
            <div style={{ display: "grid", gap: "0.3rem" }}>
              {DOC_SECTIONS.slice(0, 6).map((sec) => (
                <button
                  key={`rail-${sec.id}`}
                  type="button"
                  onClick={() => jumpTo(sec.id)}
                  style={{
                    textAlign: "left",
                    background: "transparent",
                    border: "none",
                    padding: "0.2rem 0",
                    fontSize: "0.79rem",
                    color: activeId === sec.id ? "var(--ink-primary)" : "var(--ink-muted)",
                    cursor: "pointer",
                  }}
                >
                  {sec.num} {sec.title}
                </button>
              ))}
            </div>
            <div style={{ display: "grid", gap: "0.35rem", fontSize: "0.77rem", borderTop: "1px solid var(--border-subtle)", paddingTop: "0.75rem" }}>
              <a href={REPO_INFO.reviewUrl} target="_blank" rel="noreferrer" className="mono" style={{ color: "var(--accent)" }}>
                PROJECT_REVIEW.md ↗
              </a>
              <a href={REPO_INFO.archiveUrl} target="_blank" rel="noreferrer" className="mono" style={{ color: "var(--ink-secondary)" }}>
                audit/ARCHIVE.md ↗
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
