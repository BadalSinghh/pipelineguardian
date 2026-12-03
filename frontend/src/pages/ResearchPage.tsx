import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useInView, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { PipelineTraceBar } from "../components/PipelineBackground";
import { ResearchPaperCard } from "../components/ResearchPaperCard";
import { usePipeline } from "../context/PipelineContext";
import { COMMON_EVALUATION_ROWS, PHASE10_POPULATION } from "../data/evaluation";

const RESEARCH_NAV_SECTIONS = [
  { id: "research-overview", label: "Overview", stage: "rule" },
  { id: "research-protocol", label: "Protocol", stage: "context" },
  { id: "research-architectures", label: "Architectures", stage: "reasoning" },
  { id: "research-corpus", label: "Corpus & Scope", stage: "evidence" },
] as const;

const PILLARS = [
  {
    index: "01 · THE QUESTION",
    headline: "Rules: high precision. LLMs: higher recall.",
    detail:
      "Deterministic rules hit 0.9000 precision on preprocessing bugs but miss alias chains; zero-shot LLMs expand recall at the cost of false positives.",
  },
  {
    index: "02 · THE APPROACH",
    headline: "Fact-only AST context without rule verdicts.",
    detail:
      "context_builder.py extracts raw call sites and split positions into NotebookContext, verified via automated import bans against detector verdicts.",
  },
  {
    index: "03 · THE EVIDENCE",
    headline: "+0.0533 Macro-F1 over llm_only (p = 0.0218).",
    detail:
      "Evaluated on N = 62 common Yang et al. notebooks; reveals a 32-FP filtering defect inside hybrid escalation.",
  },
] as const;

const ARCH_ONE_LINERS: Record<(typeof COMMON_EVALUATION_ROWS)[number]["id"], string> = {
  llm_with_context: "Raw source paired with fact-only AST NotebookContext.",
  llm_only: "Zero-shot raw source audit via qwen/qwen3.8-27b.",
  hybrid: "Rule PASS + LLM escalation (unfiltered 32 pre FPs).",
  rule_only: "Pure deterministic AST and regex detectors.",
};

const PROTOCOL_STEPS = [
  {
    id: "rule",
    step: "01",
    label: "CONTEXT / RULE",
    title: "Extract AST facts",
    note: "context_builder.py parses cells without rule verdicts.",
  },
  {
    id: "reasoning",
    step: "02",
    label: "REASONING",
    title: "Run 4 conditions",
    note: "conditions.py executes rule, zero-shot, context, and hybrid.",
  },
  {
    id: "prediction",
    step: "03",
    label: "PREDICTION",
    title: "K = 3 majority vote",
    note: "qwen/qwen3.8-27b at temp = 0 scores common N = 62.",
  },
  {
    id: "evidence",
    step: "04",
    label: "EVIDENCE",
    title: "Bootstrap & McNemar",
    note: "Paired B = 5,000 resamples with Holm + BH-FDR corrections.",
  },
] as const;

const SCOPE_BOUNDARIES = [
  {
    summary: "No schema or validation trigger evaluation on Yang corpus",
    detail: "df = None in Phase 10, so schema_inspector and validation_strategy_reviewer paths were not exercised.",
  },
  {
    summary: "Multiple-testing raw p = 0.0391 on multi does not survive correction",
    detail: "Fails Holm-Bonferroni (0.4297) and BH-FDR (0.1172); primary significance rests on Macro-F1 bootstrap.",
  },
  {
    summary: "Real-world inter-rater agreement corpus remains uncollected",
    detail: "0 dual-annotated notebooks collected; Cohen's kappa is NOT RUN and experiment_config.yaml stays UNFROZEN.",
  },
  {
    summary: "Exploratory learned detectors remain isolated",
    detail: "eval/learned_detector/ RF and GIN experiments are excluded from both production CLI/API and this comparison.",
  },
] as const;

function AnimatedCount({
  target,
  decimals = 0,
}: {
  target: number;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    if (!inView || prefersReduced) {
      setDisplay(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 520;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target * eased);
      if (progress < 1) raf = window.requestAnimationFrame(tick);
      else setDisplay(target);
    };
    setDisplay(0);
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [inView, prefersReduced, target]);

  return (
    <span ref={ref} style={{ fontVariantNumeric: "tabular-nums" }}>
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display)}
    </span>
  );
}

export function ResearchPage() {
  const [activeSectionId, setActiveSectionId] = useState<string>("research-overview");
  const { setActiveStageOverride } = usePipeline();
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const ids = RESEARCH_NAV_SECTIONS.map((s) => s.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0 || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          const hitId = visible[0].target.id;
          setActiveSectionId(hitId);
          const match = RESEARCH_NAV_SECTIONS.find((s) => s.id === hitId);
          if (match) setActiveStageOverride(match.stage);
        }
      },
      { rootMargin: "-22% 0px -55% 0px", threshold: [0.15, 0.4, 0.7] }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [setActiveStageOverride]);

  const jumpTo = (id: string, stage: string) => {
    setActiveSectionId(id);
    setActiveStageOverride(stage);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div>
      {/* Subtle Sticky Section Navigation */}
      <nav className="eval-subnav" aria-label="Research sections">
        <div className="eval-container eval-subnav__inner">
          <span className="mono" style={{ fontSize: "0.7rem", color: "var(--ink-muted)", whiteSpace: "nowrap" }}>
            RESEARCH STUDY · N = {PHASE10_POPULATION.commonScoredN}
          </span>
          <div className="eval-subnav__links">
            {RESEARCH_NAV_SECTIONS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpTo(item.id, item.stage)}
                className={`eval-subnav__link ${
                  activeSectionId === item.id ? "eval-subnav__link--active" : ""
                }`}
                style={{
                  border: "none",
                  background: activeSectionId === item.id ? "var(--accent-soft)" : "transparent",
                  cursor: "pointer",
                }}
              >
                <span>{item.label}</span>
                {idx < RESEARCH_NAV_SECTIONS.length - 1 && (
                  <span style={{ opacity: 0.35, marginLeft: "0.2rem" }} aria-hidden="true">
                    ·
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* HERO: Study Framing + Technical Paper Artifact + 3 Pillars */}
      <section id="research-overview" className="eval-section eval-section--first" data-pipeline-stage="rule">
        <div className="eval-container stack" style={{ gap: "2rem" }}>
          <div className="research-hero-grid">
            <motion.div
              className="stack"
              style={{ gap: "1.1rem" }}
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="section-index">RESEARCH STUDY · PHASE 10</span>
              <h1
                style={{
                  fontSize: "clamp(2.25rem, 1.65rem + 2vw, 3.35rem)",
                  lineHeight: 1.05,
                  letterSpacing: "-0.032em",
                  fontWeight: 600,
                  textWrap: "balance",
                }}
              >
                Four architectures.
                <br />
                One evaluation framework.
              </h1>
              <p className="prose" style={{ fontSize: "clamp(0.96rem, 0.92rem + 0.2vw, 1.08rem)", maxWidth: "46ch" }}>
                Testing whether fact-only AST context improves LLM detection of silent ML bugs over zero-shot prompting and pure static rules.
              </p>

              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", paddingTop: "0.25rem" }}>
                <Link to="/evaluation" className="btn btn--primary btn--sm">
                  <span>Evaluation Dashboard</span>
                  <ArrowRight size={14} className="btn__arrow" aria-hidden="true" />
                </Link>
                <Link to="/architecture" className="btn btn--secondary btn--sm">
                  <span>System Architecture</span>
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            >
              <ResearchPaperCard />
            </motion.div>
          </div>

          {/* Compact 3-Pillar Research Summary Strip */}
          <div className="research-pillars">
            {PILLARS.map((pillar) => (
              <div
                key={pillar.index}
                className="panel"
                style={{
                  padding: "1.35rem 1.55rem",
                  display: "grid",
                  gap: "0.55rem",
                  alignContent: "start",
                }}
              >
                <span className="mono" style={{ fontSize: "0.69rem", color: "var(--accent)", letterSpacing: "0.08em" }}>
                  {pillar.index}
                </span>
                <h2 style={{ fontSize: "1.02rem", fontWeight: 600, lineHeight: 1.3 }}>
                  {pillar.headline}
                </h2>
                <details className="eval-details">
                  <summary>Inspect details +</summary>
                  <p style={{ fontSize: "0.82rem", color: "var(--ink-secondary)", lineHeight: 1.52, paddingTop: "0.5rem" }}>
                    {pillar.detail}
                  </p>
                </details>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 01: EXPERIMENTAL PROTOCOL VISUAL FLOW */}
      <section id="research-protocol" className="eval-section" data-pipeline-stage="context">
        <div className="eval-container stack" style={{ gap: "1.5rem" }}>
          <div className="eval-section-head">
            <div className="eval-section-title-group">
              <span className="section-index">01 / EXPERIMENTAL PROTOCOL</span>
              <h2>Controlled context isolation (conditions.py).</h2>
            </div>

            <PipelineTraceBar
              steps={PROTOCOL_STEPS.map((s) => ({ id: s.id, label: s.label }))}
              activeStepId="reasoning"
              completedStepIds={["rule"]}
              animated={false}
            />
          </div>

          <div className="research-protocol-strip">
            {PROTOCOL_STEPS.map((st) => (
              <div
                key={st.step}
                className="panel--inset"
                style={{ padding: "1.25rem 1.4rem", display: "grid", gap: "0.4rem", alignContent: "start" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="mono" style={{ fontSize: "0.69rem", color: "var(--ink-muted)" }}>
                    STAGE {st.step}
                  </span>
                  <span className="mono" style={{ fontSize: "0.69rem", color: st.id === "reasoning" ? "var(--accent)" : "var(--ink-secondary)" }}>
                    {st.label}
                  </span>
                </div>
                <div style={{ fontSize: "0.96rem", fontWeight: 600, color: "var(--ink-primary)" }}>
                  {st.title}
                </div>
                <div style={{ fontSize: "0.81rem", color: "var(--ink-secondary)", lineHeight: 1.48 }}>
                  {st.note}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 02: FOUR ARCHITECTURES COMPARISON */}
      <section id="research-architectures" className="eval-section" data-pipeline-stage="reasoning">
        <div className="eval-container stack" style={{ gap: "1.5rem" }}>
          <div className="eval-section-head">
            <div className="eval-section-title-group">
              <span className="section-index">02 / EXPERIMENTAL CONDITIONS</span>
              <h2>Four-architecture benchmark (N = {PHASE10_POPULATION.commonScoredN}).</h2>
            </div>
            <span className="mono" style={{ fontSize: "0.75rem", color: "var(--ink-secondary)" }}>
              Majority vote K = {PHASE10_POPULATION.runsPerNotebook} · {PHASE10_POPULATION.model}
            </span>
          </div>

          <div className="research-arch-grid">
            {COMMON_EVALUATION_ROWS.map((arch, idx) => {
              const isBest = arch.id === "llm_with_context";
              return (
                <motion.article
                  key={arch.id}
                  className="panel panel--interactive"
                  initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.35, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    padding: "1.55rem 1.75rem",
                    display: "grid",
                    gap: "0.85rem",
                    alignContent: "start",
                    borderColor: isBest ? "var(--accent-border)" : undefined,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="mono" style={{ fontSize: "0.69rem", color: isBest ? "var(--accent)" : "var(--ink-muted)", letterSpacing: "0.08em" }}>
                      ARCHITECTURE 0{idx + 1}
                    </span>
                    {isBest && (
                      <span className="mono" style={{ fontSize: "0.68rem", color: "var(--accent)" }}>
                        TOP MACRO-F1
                      </span>
                    )}
                  </div>

                  <div className="mono" style={{ fontSize: "0.88rem", fontWeight: 600, color: "var(--ink-primary)" }}>
                    {arch.id}
                  </div>

                  <div
                    className="display-font"
                    style={{
                      fontSize: "clamp(1.85rem, 1.5rem + 0.9vw, 2.35rem)",
                      fontWeight: 700,
                      letterSpacing: "-0.035em",
                      lineHeight: 1,
                      color: isBest ? "var(--accent)" : "var(--ink-primary)",
                    }}
                  >
                    <AnimatedCount target={arch.macroF1} decimals={4} />
                  </div>

                  <div className="bar-track" aria-hidden="true">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${Math.round(arch.macroF1 * 100)}%` }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      className={`bar-fill ${isBest ? "" : "bar-fill--muted"}`}
                      style={!isBest ? { opacity: idx === 1 ? 0.72 : idx === 2 ? 0.54 : 0.42 } : undefined}
                    />
                  </div>

                  <p style={{ fontSize: "0.83rem", color: "var(--ink-secondary)", lineHeight: 1.48 }}>
                    {ARCH_ONE_LINERS[arch.id]}
                  </p>

                  <details className="eval-details">
                    <summary>View methodology +</summary>
                    <div style={{ display: "grid", gap: "0.45rem", paddingTop: "0.55rem", fontSize: "0.78rem", color: "var(--ink-secondary)" }}>
                      <p style={{ lineHeight: 1.5 }}>{arch.mechanism}</p>
                      <div className="mono" style={{ color: "var(--ink-muted)", fontSize: "0.73rem" }}>
                        pre {arch.pre.f1.toFixed(4)} · overlap {arch.overlap.f1.toFixed(4)} · multi {arch.multi.f1.toFixed(4)}
                      </div>
                    </div>
                  </details>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 03: CORPUS ACCOUNTING FUNNEL & SCOPE BOUNDARIES */}
      <section id="research-corpus" className="eval-section eval-section--last" data-pipeline-stage="evidence">
        <div className="eval-container stack" style={{ gap: "1.5rem" }}>
          <div className="eval-section-head">
            <div className="eval-section-title-group">
              <span className="section-index">03 / CORPUS &amp; SCOPE</span>
              <h2>Yang et al. (2022) population accounting.</h2>
            </div>
            <span className="mono" style={{ fontSize: "0.75rem", color: "var(--ink-secondary)" }}>
              100 → 86 → 62 scored notebooks
            </span>
          </div>

          <div className="grid-2" style={{ gap: "1.65rem", alignItems: "start" }}>
            {/* LEFT: Visual Population Funnel */}
            <div className="panel" style={{ padding: "1.65rem 1.85rem", display: "grid", gap: "1.1rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span className="mono" style={{ fontSize: "0.74rem", color: "var(--accent)", letterSpacing: "0.08em" }}>
                  POPULATION FUNNEL
                </span>
                <ArrowDown size={14} style={{ color: "var(--ink-muted)" }} aria-hidden="true" />
              </div>

              <div style={{ display: "grid", gap: "0.75rem" }}>
                {[
                  {
                    label: "Raw Yang ground truth",
                    count: PHASE10_POPULATION.rawCorpusTotal,
                    pct: 100,
                    note: "Initial curated notebooks",
                    accent: false,
                  },
                  {
                    label: "Eligible manifest",
                    count: PHASE10_POPULATION.manifestEligible,
                    pct: 86,
                    note: `${PHASE10_POPULATION.excludedAtCuration} excluded before run`,
                    accent: false,
                  },
                  {
                    label: "Common scored population",
                    count: PHASE10_POPULATION.commonScoredN,
                    pct: 62,
                    note: `${PHASE10_POPULATION.deferredUnionCount} rate-limit deferred`,
                    accent: true,
                  },
                ].map((stage, idx) => (
                  <div key={stage.label}>
                    <div
                      className="research-funnel-row"
                      style={stage.accent ? { borderColor: "var(--accent-border)" } : undefined}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.75rem" }}>
                        <span style={{ fontSize: "0.88rem", fontWeight: stage.accent ? 600 : 500, color: "var(--ink-primary)" }}>
                          {stage.label}
                        </span>
                        <span
                          className="mono"
                          style={{
                            fontSize: "1.15rem",
                            fontWeight: 600,
                            color: stage.accent ? "var(--accent)" : "var(--ink-primary)",
                          }}
                        >
                          <AnimatedCount target={stage.count} />
                        </span>
                      </div>

                      <div className="research-funnel-track" aria-hidden="true">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${stage.pct}%` }}
                          viewport={{ once: true, amount: 0.3 }}
                          transition={{ duration: 0.55, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                          style={{
                            height: "100%",
                            borderRadius: "4px",
                            background: stage.accent ? "var(--accent)" : "rgba(235, 238, 240, 0.28)",
                          }}
                        />
                      </div>

                      <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                        {stage.note}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <details className="eval-details">
                <summary>Show exclusion &amp; rate-limit breakdown +</summary>
                <div className="mono" style={{ paddingTop: "0.55rem", fontSize: "0.75rem", color: "var(--ink-secondary)", display: "grid", gap: "0.3rem", lineHeight: 1.5 }}>
                  <div>Curation exclusion: {PHASE10_POPULATION.exclusionBreakdown}.</div>
                  <div>
                    Groq rate limits ({PHASE10_POPULATION.itpmLimit} ITPM / {PHASE10_POPULATION.otpmLimit} OTPM):{" "}
                    {PHASE10_POPULATION.deferredRunsTotal} deferred runs ({PHASE10_POPULATION.deferredPreflightITPM} ITPM +{" "}
                    {PHASE10_POPULATION.deferredRuntimeOTPM} OTPM); {PHASE10_POPULATION.successfulRunsTotal}/
                    {PHASE10_POPULATION.plannedRunsTotal} succeeded.
                  </div>
                </div>
              </details>
            </div>

            {/* RIGHT: Compact Study Scope Boundaries */}
            <div className="panel" style={{ padding: "1.65rem 1.85rem", display: "grid", gap: "1rem", alignContent: "start" }}>
              <span className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-muted)", letterSpacing: "0.08em" }}>
                WHAT THIS STUDY DOES NOT CLAIM
              </span>

              <ul style={{ display: "grid", gap: "0.68rem", fontSize: "0.86rem", color: "var(--ink-primary)" }}>
                {SCOPE_BOUNDARIES.map((item) => (
                  <li key={item.summary} style={{ display: "grid", gap: "0.18rem" }}>
                    <span style={{ fontWeight: 500 }}>• {item.summary}</span>
                  </li>
                ))}
              </ul>

              <details className="eval-details">
                <summary>Inspect exact scope caveats +</summary>
                <ul style={{ display: "grid", gap: "0.55rem", paddingTop: "0.6rem", fontSize: "0.8rem", color: "var(--ink-secondary)", lineHeight: 1.5 }}>
                  {SCOPE_BOUNDARIES.map((item) => (
                    <li key={item.summary}>
                      <strong style={{ color: "var(--ink-primary)" }}>{item.summary}:</strong> {item.detail}
                    </li>
                  ))}
                </ul>
              </details>

              <div
                style={{
                  borderTop: "1px solid var(--border-subtle)",
                  paddingTop: "0.9rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "0.75rem",
                }}
              >
                <span className="mono" style={{ fontSize: "0.73rem", color: "var(--ink-muted)" }}>
                  Full statistical tables &amp; McNemar corrections
                </span>
                <Link to="/evaluation" className="btn btn--secondary btn--sm">
                  <span>Inspect Full Statistics</span>
                  <ArrowRight size={13} className="btn__arrow" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
