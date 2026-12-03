import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { HeroPipelineBackdrop } from "../components/HeroPipelineBackdrop";
import { LiveAuditWorkbench } from "../components/LiveAuditWorkbench";
import { SectionPipelineBridge } from "../components/PipelineBackground";
import { ResearchPaperCard } from "../components/ResearchPaperCard";
import { SectionHeader } from "../components/SectionHeader";
import { usePipeline } from "../context/PipelineContext";
import { COMMON_EVALUATION_ROWS, PHASE10_POPULATION } from "../data/evaluation";

const DETECTION_MODULES = [
  {
    name: "Leakage",
    token: "scaler_fit_before_split",
    desc: "Pre-split scaling, encoding, and full-dataset fillna stats.",
  },
  {
    name: "Reproducibility",
    token: "missing_random_state",
    desc: "Unseeded splits, estimators, PyTorch, NumPy, and Python RNG.",
  },
  {
    name: "Schema",
    token: "SchemaSignals",
    desc: "Detects timestamps, repeated entity IDs, and <10% imbalance.",
  },
  {
    name: "Validation",
    token: "validation_strategy_mismatch",
    desc: "Schema-gated qwen/qwen3.8-27b split strategy review.",
  },
  {
    name: "Evidence",
    token: "Issue + AuditReport",
    desc: "Typed line-level findings with concrete fixes — no black-box score.",
  },
];

const EVIDENCE_NUMBERS = [
  { label: "Yang Common Set (N=62)", value: "0.4944", note: "Macro-F1 · llm_with_context", accent: true },
  { label: "Context Gain vs LLM Only", value: "+0.0533", note: "95% CI [+0.0125, +0.1027] · p = 0.0218" },
  { label: "Synthetic Fixtures (40)", value: "1.0000", note: "Controlled deterministic rules (not real-world)" },
  { label: "Validation Benchmark (11)", value: "90.91%", note: "10/11 accuracy · 1 documented FP" },
];

export function HomePage() {
  const { activeStage } = usePipeline();

  return (
    <div>
      {/* HERO: Centered Cinematic Wordmark + Animated Pipeline Backdrop */}
      <section className="cinematic-hero" data-pipeline-stage="code">
        <div className="faint-grid-layer" aria-hidden="true" />
        <HeroPipelineBackdrop />

        <div className="hero-center">
          <span className="eyebrow">ML Engineering Correctness</span>
          <h1 className="hero-wordmark">PipelineGuardian</h1>
          <p className="hero-statement">
            Find the methodological bugs your ML pipeline doesn’t raise.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem", justifyContent: "center", paddingTop: "0.4rem" }}>
            <Link to="/audit" className="btn btn--primary">
              <span>Run an Audit</span>
              <ArrowRight size={15} className="btn__arrow" aria-hidden="true" />
            </Link>
            <Link to="/research" className="btn btn--secondary">
              <span>Explore Research</span>
            </Link>
          </div>
        </div>
      </section>

      <SectionPipelineBridge active={activeStage === "inspect"} />

      {/* SECTION 01: INSPECT — Wide Interactive Audit Visual */}
      <section id="inspect" className="section" data-pipeline-stage="inspect">
        <div className="container stack" style={{ gap: "1.75rem" }}>
          <SectionHeader
            index="01 / INSPECT"
            title="From source code to evidence."
            description="Audit ML pipelines for silent methodological failures."
          />
          <LiveAuditWorkbench />
        </div>
      </section>

      <SectionPipelineBridge active={activeStage === "catches"} />

      {/* SECTION 02: THE PROBLEM — Minimal Visual Contrast */}
      <section className="section" data-pipeline-stage="inspect">
        <div className="container stack" style={{ gap: "2rem" }}>
          <div className="stack" style={{ gap: "0.5rem" }}>
            <span className="section-index">02 / THE PROBLEM</span>
            <h2
              style={{
                fontSize: "clamp(2rem, 1.5rem + 2vw, 3.25rem)",
                lineHeight: 1.06,
                letterSpacing: "-0.03em",
                fontWeight: 600,
              }}
            >
              Syntactically valid.
              <br />
              <span style={{ color: "var(--ink-secondary)" }}>Methodologically wrong.</span>
            </h2>
          </div>

          <div className="grid-2">
            <div className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                  RUNTIME / PYTEST
                </span>
                <span className="mono" style={{ fontSize: "0.74rem", color: "var(--status-pass)" }}>
                  EXIT 0 · PASSES
                </span>
              </div>
              <pre
                className="panel--inset mono"
                style={{
                  padding: "1rem 1.15rem",
                  fontSize: "0.8rem",
                  color: "var(--ink-secondary)",
                  overflowX: "auto",
                  margin: 0,
                }}
              >{`$ python train.py
accuracy: 0.9412
status:   no exceptions raised`}</pre>
            </div>

            <div className="panel" style={{ display: "grid", gap: "0.85rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                  PIPELINEGUARDIAN AST
                </span>
                <span className="mono" style={{ fontSize: "0.74rem", color: "var(--severity-high)" }}>
                  ● HIGH · LINE 11
                </span>
              </div>
              <pre
                className="panel--inset mono"
                style={{
                  padding: "1rem 1.15rem",
                  fontSize: "0.8rem",
                  color: "var(--ink-primary)",
                  overflowX: "auto",
                  margin: 0,
                  borderLeft: "2px solid var(--severity-high)",
                }}
              >{`11 | scaler.fit_transform(X)  # before split
13 | train_test_split(X_scaled, y)`}</pre>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 03: WHAT IT CATCHES */}
      <section className="section" data-pipeline-stage="catches">
        <div className="container stack" style={{ gap: "1.75rem" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem" }}>
            <SectionHeader
              index="03 / WHAT IT CATCHES"
              title="Five inspection primitives."
            />
            <Link to="/findings" className="mono" style={{ fontSize: "0.78rem", color: "var(--accent)", marginBottom: "2rem" }}>
              All Checks &amp; Research Scope →
            </Link>
          </div>

          <div className="grid-5">
            {DETECTION_MODULES.map((m) => (
              <div
                key={m.name}
                className="panel panel--interactive"
                style={{ display: "grid", gap: "0.55rem", alignContent: "start" }}
              >
                <code style={{ fontSize: "0.72rem", color: "var(--accent)" }}>{m.token}</code>
                <h3 style={{ fontSize: "1.08rem", fontWeight: 600 }}>{m.name}</h3>
                <p style={{ fontSize: "0.84rem", color: "var(--ink-secondary)", lineHeight: 1.5 }}>
                  {m.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <SectionPipelineBridge active={activeStage === "evaluation"} />

      {/* SECTION 04: THE RESEARCH */}
      <section className="section" data-pipeline-stage="evaluation">
        <div className="container stack" style={{ gap: "1.75rem" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem" }}>
            <SectionHeader
              index="04 / THE RESEARCH"
              title="Four architectures. One evaluation framework."
            />
            <Link to="/research" className="mono" style={{ fontSize: "0.78rem", color: "var(--accent)", marginBottom: "2rem" }}>
              Research Study →
            </Link>
          </div>

          <div className="panel" style={{ display: "grid", gap: "1.15rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
              <span className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                YANG ET AL. (2022) COMMON SET · N = {PHASE10_POPULATION.commonScoredN}
              </span>
              <span className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                {PHASE10_POPULATION.model} · K = 3 MAJORITY VOTE
              </span>
            </div>

            <div style={{ display: "grid", gap: "0.95rem" }}>
              {COMMON_EVALUATION_ROWS.map((row) => (
                <div key={row.id} style={{ display: "grid", gap: "0.35rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem" }}>
                    <span className="mono" style={{ color: "var(--ink-primary)", fontWeight: 500 }}>
                      {row.id.toUpperCase()}
                    </span>
                    <span
                      className="mono"
                      style={{
                        color: row.id === "llm_with_context" ? "var(--accent)" : "var(--ink-secondary)",
                        fontWeight: row.id === "llm_with_context" ? 600 : 400,
                      }}
                    >
                      {row.macroF1.toFixed(4)}
                    </span>
                  </div>
                  <div className="bar-track" aria-hidden="true">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${Math.round(row.macroF1 * 100)}%` }}
                      viewport={{ once: true, amount: 0.35 }}
                      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      className={`bar-fill ${
                        row.id === "llm_with_context"
                          ? ""
                          : row.id === "hybrid"
                          ? "bar-fill--warn"
                          : "bar-fill--muted"
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 05: THE EVIDENCE */}
      <section className="section" data-pipeline-stage="evaluation">
        <div className="container stack" style={{ gap: "1.75rem" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem" }}>
            <SectionHeader
              index="05 / THE EVIDENCE"
              title="Measured results."
            />
            <Link to="/evaluation" className="mono" style={{ fontSize: "0.78rem", color: "var(--accent)", marginBottom: "2rem" }}>
              Full Evaluation &amp; Limitations →
            </Link>
          </div>

          <div className="grid-4">
            {EVIDENCE_NUMBERS.map((item) => (
              <motion.div
                key={item.label}
                className="metric-card"
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="metric-card__label">{item.label}</span>
                <span
                  className="metric-card__value"
                  style={item.accent ? { color: "var(--accent)" } : undefined}
                >
                  {item.value}
                </span>
                <span className="metric-card__note">{item.note}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <SectionPipelineBridge active={activeStage === "paper"} />

      {/* SECTION 06: RESEARCH PAPER */}
      <section className="section" data-pipeline-stage="paper">
        <div className="container stack" style={{ gap: "1.5rem" }}>
          <span className="section-index">06 / RESEARCH PAPER</span>
          <ResearchPaperCard />
        </div>
      </section>

      {/* SECTION 07: FINAL CTA */}
      <section className="section" style={{ borderBottom: "none" }}>
        <div
          className="container"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1.5rem",
          }}
        >
          <div className="stack" style={{ gap: "0.35rem" }}>
            <h2
              style={{
                fontSize: "clamp(1.75rem, 1.35rem + 1.5vw, 2.65rem)",
                letterSpacing: "-0.03em",
                fontWeight: 600,
              }}
            >
              Audit the pipeline.{" "}
              <span style={{ color: "var(--ink-secondary)" }}>Find what testing misses.</span>
            </h2>
          </div>

          <Link to="/audit" className="btn btn--primary">
            <span>Run an Audit</span>
            <ArrowRight size={15} className="btn__arrow" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
