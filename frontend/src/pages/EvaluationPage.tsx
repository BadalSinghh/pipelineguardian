import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { usePipeline } from "../context/PipelineContext";
import {
  BOOTSTRAP_MACRO_F1_PAIRS,
  COMMON_EVALUATION_ROWS,
  DOCUMENTED_LIMITATIONS,
  MCNEMAR_HIGHLIGHTS,
  PHASE10_POPULATION,
  SUB_BENCHMARKS,
} from "../data/evaluation";

const EVAL_NAV_SECTIONS = [
  { id: "eval-overview", label: "Overview", stage: "finding" },
  { id: "eval-architecture", label: "Architecture", stage: "truth" },
  { id: "eval-statistics", label: "Statistics", stage: "prediction" },
  { id: "eval-findings", label: "Findings", stage: "metric" },
  { id: "eval-limitations", label: "Limitations", stage: "metric" },
] as const;

const METRIC_STRIP_CARDS: { label: string; value: string; note: string; accent?: boolean }[] = [
  {
    label: "RAW CORPUS",
    value: String(PHASE10_POPULATION.rawCorpusTotal),
    note: `${PHASE10_POPULATION.excludedAtCuration} excluded at curation`,
  },
  {
    label: "MANIFEST ELIGIBLE",
    value: String(PHASE10_POPULATION.manifestEligible),
    note: `${PHASE10_POPULATION.successfulRunsTotal}/${PHASE10_POPULATION.plannedRunsTotal} runs succeeded`,
  },
  {
    label: "COMMON SET (N)",
    value: String(PHASE10_POPULATION.commonScoredN),
    note: `${PHASE10_POPULATION.groundTruthPositivesN62.pre.pos} pre · ${PHASE10_POPULATION.groundTruthPositivesN62.overlap.pos} overlap · ${PHASE10_POPULATION.groundTruthPositivesN62.multi.pos} multi`,
    accent: true,
  },
  {
    label: "BOOTSTRAP Δ",
    value: "+0.0533",
    note: "95% CI [+0.0125, +0.1027]",
  },
];

const STRENGTH_POINTS = [
  {
    summary: "Deterministic precision with zero API cost",
    detail:
      "rule_only reaches 0.9000 precision on pre and 0.8333 on multi (F1 = 1.0000 on controlled fixtures; 0.3757 Macro-F1 on Yang N=62).",
  },
  {
    summary: "Fact-only AST context improves LLM reasoning (+0.0533)",
    detail:
      "NotebookContext boosts Macro-F1 from 0.4411 to 0.4944 over zero-shot llm_only on N = 62 (paired bootstrap p = 0.0218).",
  },
  {
    summary: "Schema gating avoids unnecessary LLM inference",
    detail:
      "In production (agent.py), validation_strategy_reviewer runs only when SchemaSignals.has_trigger detects timestamps, groups, or <10% imbalance.",
  },
] as const;

export function EvaluationPage() {
  const [populationView, setPopulationView] = useState<"common" | "unconstrained">("common");
  const [activeCategory, setActiveCategory] = useState<"all" | "pre" | "overlap" | "multi">("all");
  const [activeSectionId, setActiveSectionId] = useState<string>("eval-overview");
  const { setActiveStageOverride } = usePipeline();

  const learnedDetector = SUB_BENCHMARKS.find((s) => s.id === "learned_detector");
  const primarySubBenchmarks = SUB_BENCHMARKS.filter((s) => s.id !== "learned_detector");

  useEffect(() => {
    const ids = EVAL_NAV_SECTIONS.map((s) => s.id);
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
          const match = EVAL_NAV_SECTIONS.find((s) => s.id === hitId);
          if (match) setActiveStageOverride(match.stage);
        }
      },
      { rootMargin: "-22% 0px -55% 0px", threshold: [0.15, 0.4, 0.7] }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [setActiveStageOverride]);

  const jumpToSection = (id: string, stage: string) => {
    setActiveSectionId(id);
    setActiveStageOverride(stage);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div>
      {/* Compact Sticky Section Navigator */}
      <nav className="eval-subnav" aria-label="Evaluation sections">
        <div className="eval-container eval-subnav__inner">
          <span className="mono" style={{ fontSize: "0.7rem", color: "var(--ink-muted)", whiteSpace: "nowrap" }}>
            PHASE 10 · N = {PHASE10_POPULATION.commonScoredN}
          </span>
          <div className="eval-subnav__links">
            {EVAL_NAV_SECTIONS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToSection(item.id, item.stage)}
                className={`eval-subnav__link ${
                  activeSectionId === item.id ? "eval-subnav__link--active" : ""
                }`}
                style={{ border: "none", background: activeSectionId === item.id ? "var(--accent-soft)" : "transparent", cursor: "pointer" }}
              >
                <span>{item.label}</span>
                {idx < EVAL_NAV_SECTIONS.length - 1 && (
                  <span style={{ opacity: 0.35, marginLeft: "0.2rem" }} aria-hidden="true">
                    ·
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* SECTION 00: OPENING EVALUATION SUMMARY + KEY FINDING + COMPACT METRIC STRIP */}
      <section id="eval-overview" className="eval-section eval-section--first" data-pipeline-stage="finding">
        <div className="eval-container stack" style={{ gap: "1.65rem" }}>
          <div className="panel eval-overview-panel">
            <div className="eval-overview-grid">
              {/* Left: Primary Headline Metric + Key Finding */}
              <div className="stack" style={{ gap: "1.15rem" }}>
                <span className="section-index">
                  EVALUATION · PHASE 10 COMMON SET (N = {PHASE10_POPULATION.commonScoredN})
                </span>

                <h1 style={{ display: "flex", alignItems: "baseline", gap: "0.95rem", flexWrap: "wrap", fontWeight: 600 }}>
                  <span
                    className="display-font"
                    style={{
                      fontSize: "clamp(2.5rem, 1.9rem + 2.2vw, 3.65rem)",
                      fontWeight: 700,
                      letterSpacing: "-0.04em",
                      lineHeight: 0.96,
                      color: "var(--accent)",
                    }}
                  >
                    0.4944
                  </span>
                  <span className="stack" style={{ gap: "0.12rem" }}>
                    <span className="mono" style={{ fontSize: "0.84rem", fontWeight: 600 }}>
                      Macro-F1
                    </span>
                    <span className="mono" style={{ fontSize: "0.75rem", color: "var(--ink-secondary)", fontWeight: 400 }}>
                      llm_with_context · +{0.0533} improvement
                    </span>
                  </span>
                </h1>

                <div className="eval-key-finding">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span className="mono" style={{ fontSize: "0.69rem", color: "var(--accent)", letterSpacing: "0.08em" }}>
                      KEY FINDING
                    </span>
                    <span className="mono" style={{ fontSize: "0.71rem", color: "var(--ink-secondary)" }}>
                      +0.0533 vs llm_only · p = 0.0218
                    </span>
                  </div>
                  <p style={{ fontSize: "0.86rem", color: "var(--ink-primary)", lineHeight: 1.48 }}>
                    Context-aware LLM auditing produced the strongest Macro-F1 on the Phase 10 common set, isolating whether fact-only AST call sites improve detection over raw source alone.
                  </p>
                </div>

                <details className="eval-details">
                  <summary>Show methodology details →</summary>
                  <div
                    className="mono"
                    style={{
                      paddingTop: "0.55rem",
                      fontSize: "0.74rem",
                      color: "var(--ink-secondary)",
                      display: "grid",
                      gap: "0.28rem",
                      lineHeight: 1.5,
                    }}
                  >
                    <div>
                      Sources: <code>eval/phase10_common_evaluation.json</code> · <code>eval/statistical_results.json</code>
                    </div>
                    <div>
                      Model: {PHASE10_POPULATION.model} ({PHASE10_POPULATION.provider}) · temp ={" "}
                      {PHASE10_POPULATION.temperature} · max_tokens = {PHASE10_POPULATION.maxTokens} · K ={" "}
                      {PHASE10_POPULATION.runsPerNotebook} majority vote · df = None
                    </div>
                    <div>
                      Exclusions: {PHASE10_POPULATION.exclusionBreakdown}; {PHASE10_POPULATION.deferredUnionCount}/
                      {PHASE10_POPULATION.manifestEligible} deferred under Groq {PHASE10_POPULATION.itpmLimit} ITPM /{" "}
                      {PHASE10_POPULATION.otpmLimit} OTPM caps.
                    </div>
                  </div>
                </details>
              </div>

              {/* Right: Architecture Comparison Bars */}
              <div className="panel--inset" style={{ padding: "1.55rem 1.75rem", display: "grid", gap: "1.05rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                  <span className="mono" style={{ fontSize: "0.7rem", color: "var(--ink-muted)", letterSpacing: "0.06em" }}>
                    ARCHITECTURE COMPARISON
                  </span>
                  <span className="mono" style={{ fontSize: "0.7rem", color: "var(--ink-muted)" }}>
                    N = {PHASE10_POPULATION.commonScoredN} · MACRO-F1
                  </span>
                </div>

                <div style={{ display: "grid", gap: "0.78rem" }}>
                  {COMMON_EVALUATION_ROWS.map((row) => {
                    const isBest = row.id === "llm_with_context";
                    return (
                      <div key={row.id} style={{ display: "grid", gap: "0.3rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem" }}>
                          <span className="mono" style={{ color: isBest ? "var(--ink-primary)" : "var(--ink-secondary)", fontWeight: isBest ? 600 : 400 }}>
                            {row.id}
                          </span>
                          <span
                            className="mono"
                            style={{
                              color: isBest ? "var(--accent)" : "var(--ink-secondary)",
                              fontWeight: isBest ? 600 : 400,
                            }}
                          >
                            {row.macroF1.toFixed(4)}
                          </span>
                        </div>
                        <div className="bar-track" aria-hidden="true">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.round(row.macroF1 * 100)}%` }}
                            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                            className={`bar-fill ${isBest ? "" : "bar-fill--muted"}`}
                            style={!isBest ? { opacity: row.id === "llm_only" ? 0.72 : row.id === "hybrid" ? 0.56 : 0.42 } : undefined}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Compact 4-Card Metric Strip */}
          <div className="eval-metric-strip">
            {METRIC_STRIP_CARDS.map((card) => (
              <div key={card.label} className="eval-metric-compact">
                <span className="metric-card__label">{card.label}</span>
                <span
                  className="eval-metric-compact__value"
                  style={card.accent ? { color: "var(--accent)" } : undefined}
                >
                  {card.value}
                </span>
                <span className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-secondary)" }}>
                  {card.note}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 01: PER-CATEGORY BREAKDOWN */}
      <section id="eval-architecture" className="eval-section" data-pipeline-stage="truth">
        <div className="eval-container stack" style={{ gap: "1.4rem" }}>
          <div className="eval-section-head">
            <div className="eval-section-title-group">
              <span className="section-index">01 / ARCHITECTURE METRICS</span>
              <h2>Per-category breakdown.</h2>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
              <div className="tab-strip" role="tablist" aria-label="Evaluation population view">
                <button
                  type="button"
                  role="tab"
                  aria-selected={populationView === "common"}
                  className="tab-btn"
                  onClick={() => setPopulationView("common")}
                >
                  Common Set (N=62)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={populationView === "unconstrained"}
                  className="tab-btn"
                  onClick={() => setPopulationView("unconstrained")}
                >
                  Descriptive Unconstrained
                </button>
              </div>

              <div className="tab-strip" role="tablist" aria-label="Category filter">
                {(["all", "pre", "overlap", "multi"] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === cat}
                    className="tab-btn mono"
                    onClick={() => setActiveCategory(cat)}
                  >
                    {cat === "all" ? "All" : cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {populationView === "unconstrained" && (
            <div className="note-box note-box--warn" style={{ paddingBlock: "0.65rem" }}>
              Descriptive only — differing N values reflect length-biased Groq rate-limit deferrals across runs.
            </div>
          )}

          <div className="table-wrap">
            <table className="data-table eval-table">
              <thead>
                <tr>
                  <th>Architecture</th>
                  <th>N</th>
                  <th>Macro-F1</th>
                  {(activeCategory === "all" || activeCategory === "pre") && (
                    <>
                      <th>Pre F1 (P / R)</th>
                      <th>Pre [TP/FP/FN/TN]</th>
                    </>
                  )}
                  {(activeCategory === "all" || activeCategory === "overlap") && (
                    <th>Overlap F1 (P / R)</th>
                  )}
                  {(activeCategory === "all" || activeCategory === "multi") && (
                    <th>Multi-Test F1 (P / R)</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {COMMON_EVALUATION_ROWS.map((row) => {
                  const macro =
                    populationView === "common" ? row.macroF1 : row.macroF1Unconstrained;
                  const nCount = populationView === "common" ? row.nCommon : row.nUnconstrained;
                  const isTop = row.id === "llm_with_context";

                  return (
                    <tr key={row.id}>
                      <td className="mono" style={{ color: "var(--ink-primary)", fontWeight: isTop ? 600 : 500 }}>
                        {row.id}
                      </td>
                      <td className="num">{nCount}</td>
                      <td
                        className="num"
                        style={
                          isTop
                            ? {
                                color: "var(--accent)",
                                fontWeight: 600,
                                background: "var(--accent-tint)",
                              }
                            : undefined
                        }
                      >
                        {macro.toFixed(4)}
                      </td>
                      {(activeCategory === "all" || activeCategory === "pre") && (
                        <>
                          <td className="num" style={isTop ? { color: "var(--ink-primary)" } : undefined}>
                            {row.pre.f1.toFixed(4)}{" "}
                            <span style={{ color: "var(--ink-muted)" }}>
                              ({row.pre.precision.toFixed(4)} / {row.pre.recall.toFixed(4)})
                            </span>
                          </td>
                          <td className="num" style={{ fontSize: "0.78rem", color: "var(--ink-secondary)" }}>
                            [{row.pre.tp}/{row.pre.fp}/{row.pre.fn}/{row.pre.tn}]
                          </td>
                        </>
                      )}
                      {(activeCategory === "all" || activeCategory === "overlap") && (
                        <td className="num">
                          {row.overlap.f1.toFixed(4)}{" "}
                          <span style={{ color: "var(--ink-muted)" }}>
                            ({row.overlap.precision.toFixed(4)} / {row.overlap.recall.toFixed(4)})
                          </span>
                        </td>
                      )}
                      {(activeCategory === "all" || activeCategory === "multi") && (
                        <td className="num" style={isTop ? { color: "var(--ink-primary)" } : undefined}>
                          {row.multi.f1.toFixed(4)}{" "}
                          <span style={{ color: "var(--ink-muted)" }}>
                            ({row.multi.precision.toFixed(4)} / {row.multi.recall.toFixed(4)})
                          </span>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 02: STATISTICAL TESTS + EXPLORATORY DETECTOR INTEGRATION */}
      <section id="eval-statistics" className="eval-section" data-pipeline-stage="prediction">
        <div className="eval-container stack" style={{ gap: "1.65rem" }}>
          <div className="eval-section-head">
            <div className="eval-section-title-group">
              <span className="section-index">02 / STATISTICAL TESTS</span>
              <h2>Paired bootstrap &amp; McNemar corrections (N = 62).</h2>
            </div>
            <span className="mono" style={{ fontSize: "0.75rem", color: "var(--ink-secondary)" }}>
              Bootstrap B = 5,000 resamples · Holm-Bonferroni + BH-FDR
            </span>
          </div>

          <div className="eval-stats-grid">
            <div className="table-wrap">
              <table className="data-table eval-table">
                <thead>
                  <tr>
                    <th>Bootstrap Comparison</th>
                    <th>ΔMacro-F1</th>
                    <th>95% CI</th>
                    <th>p</th>
                  </tr>
                </thead>
                <tbody>
                  {BOOTSTRAP_MACRO_F1_PAIRS.map((b) => (
                    <tr key={b.pair}>
                      <td className="mono" style={{ color: "var(--ink-primary)", fontSize: "0.79rem" }}>
                        {b.pair}
                      </td>
                      <td
                        className="num"
                        style={
                          b.significantAlpha05
                            ? { color: "var(--accent)", fontWeight: 600, background: "var(--accent-tint)" }
                            : undefined
                        }
                      >
                        {b.observedDiff >= 0 ? `+${b.observedDiff.toFixed(4)}` : b.observedDiff.toFixed(4)}
                      </td>
                      <td className="num" style={{ fontSize: "0.76rem" }}>
                        [{b.ciLow >= 0 ? `+${b.ciLow.toFixed(4)}` : b.ciLow.toFixed(4)},{" "}
                        {b.ciHigh >= 0 ? `+${b.ciHigh.toFixed(4)}` : b.ciHigh.toFixed(4)}]
                      </td>
                      <td
                        className="num"
                        style={b.significantAlpha05 ? { color: "var(--accent)", fontWeight: 600 } : undefined}
                      >
                        {b.pValue.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="table-wrap">
              <table className="data-table eval-table">
                <thead>
                  <tr>
                    <th>McNemar Comparison (Cat)</th>
                    <th>n01 / n10</th>
                    <th>p_raw</th>
                    <th>p_Holm / BH</th>
                  </tr>
                </thead>
                <tbody>
                  {MCNEMAR_HIGHLIGHTS.map((m) => {
                    const survivesHolm = m.pHolm15 === null || m.pHolm15 < 0.05;
                    return (
                      <tr key={`${m.pair}-${m.category}`}>
                        <td style={{ fontSize: "0.79rem" }}>
                          <span className="mono" style={{ color: "var(--ink-primary)" }}>{m.pair}</span>{" "}
                          <span className="mono" style={{ color: "var(--ink-muted)" }}>({m.category})</span>
                        </td>
                        <td className="num">
                          {m.n01} / {m.n10}
                        </td>
                        <td className="num">{m.pRaw.toFixed(4)}</td>
                        <td
                          className="num"
                          style={{
                            fontSize: "0.76rem",
                            color: survivesHolm ? "var(--accent)" : "var(--ink-secondary)",
                            fontWeight: survivesHolm ? 500 : 400,
                          }}
                        >
                          {m.pHolm15 !== null ? `${m.pHolm15.toFixed(4)} / ${m.pBh15?.toFixed(4)}` : "Holm18: 0.0001"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Integrated Exploratory Detector Note */}
          {learnedDetector && (
            <div className="panel" style={{ padding: "1.65rem 1.85rem", display: "grid", gap: "1.1rem" }}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
                  <span className="section-index">EXPLORATORY DETECTOR</span>
                  <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--ink-primary)" }}>
                    Learned preprocessing detectors
                  </span>
                </div>
                <code style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>{learnedDetector.artifact}</code>
              </div>

              <div className="eval-exploratory-strip">
                <div className="eval-exploratory-stat">
                  <span className="metric-card__label">MAIN v2 RF F1</span>
                  <span className="mono" style={{ fontSize: "1.18rem", fontWeight: 600, color: "var(--ink-primary)" }}>
                    0.0000
                  </span>
                  <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                    TP=0, FN=18 (57 Yang pre)
                  </span>
                </div>
                <div className="eval-exploratory-stat">
                  <span className="metric-card__label">UNMERGED v3 RF F1</span>
                  <span className="mono" style={{ fontSize: "1.18rem", fontWeight: 600, color: "var(--ink-primary)" }}>
                    0.5641
                  </span>
                  <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                    pre-only RF ablation
                  </span>
                </div>
                <div className="eval-exploratory-stat">
                  <span className="metric-card__label">VS RULE_ONLY BASELINE</span>
                  <span className="mono" style={{ fontSize: "1.18rem", fontWeight: 600, color: "var(--accent)" }}>
                    0.6667
                  </span>
                  <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                    deterministic outperforms on 57 set
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                <span className="mono" style={{ fontSize: "0.73rem", color: "var(--ink-muted)" }}>
                  Exploratory result — not part of the primary four-architecture comparison or production CLI/API.
                </span>
                <details className="eval-details" style={{ borderTop: "none", paddingTop: 0, marginTop: 0 }}>
                  <summary>Experiment configuration +</summary>
                  <p style={{ fontSize: "0.8rem", color: "var(--ink-secondary)", paddingTop: "0.45rem", maxWidth: "85ch" }}>
                    {learnedDetector.details} {learnedDetector.caveat}
                  </p>
                </details>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 03: CONTROLLED SUB-BENCHMARKS & FINDINGS */}
      <section id="eval-findings" className="eval-section" data-pipeline-stage="metric">
        <div className="eval-container stack" style={{ gap: "1.4rem" }}>
          <div className="eval-section-head">
            <div className="eval-section-title-group">
              <span className="section-index">03 / CONTROLLED BENCHMARKS</span>
              <h2>Sub-benchmarks and agreement status.</h2>
            </div>
            <span className="mono" style={{ fontSize: "0.75rem", color: "var(--ink-secondary)" }}>
              Expand any benchmark for scope &amp; failure caveats
            </span>
          </div>

          <div className="grid-2" style={{ gap: "1.5rem" }}>
            {primarySubBenchmarks.map((sb) => (
              <article key={sb.id} className="panel" style={{ padding: "1.65rem 1.85rem", display: "grid", gap: "0.75rem", alignContent: "start" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                  <h3 style={{ fontSize: "0.98rem", fontWeight: 600 }}>{sb.name}</h3>
                  <code style={{ fontSize: "0.71rem", color: "var(--accent)" }}>{sb.artifact}</code>
                </div>
                <div className="mono" style={{ fontSize: "0.81rem", color: "var(--ink-primary)", lineHeight: 1.45 }}>
                  {sb.result}
                </div>
                <div className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
                  {sb.scope}
                </div>
                <details className="eval-details">
                  <summary>Show benchmark configuration &amp; caveat +</summary>
                  <div style={{ display: "grid", gap: "0.35rem", paddingTop: "0.5rem", fontSize: "0.8rem", color: "var(--ink-secondary)", lineHeight: 1.5 }}>
                    <p>{sb.details}</p>
                    <p style={{ color: "var(--ink-primary)" }}>{sb.caveat}</p>
                  </div>
                </details>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 04: LIMITATIONS & STRENGTHS */}
      <section id="eval-limitations" className="eval-section eval-section--last" data-pipeline-stage="metric">
        <div className="eval-container stack" style={{ gap: "1.4rem" }}>
          <div className="eval-section-head">
            <div className="eval-section-title-group">
              <span className="section-index">04 / LIMITATIONS</span>
              <h2>Where the system is strong — and where it isn’t.</h2>
            </div>
          </div>

          <div className="grid-2" style={{ gap: "1.5rem", alignItems: "start" }}>
            <div className="panel" style={{ padding: "1.75rem 1.95rem", display: "grid", gap: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--accent)", fontSize: "0.76rem" }} className="mono">
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>MEASURED STRENGTHS</span>
              </div>

              <ul style={{ display: "grid", gap: "0.65rem", fontSize: "0.86rem", color: "var(--ink-secondary)" }}>
                {STRENGTH_POINTS.map((pt) => (
                  <li key={pt.summary} style={{ display: "grid", gap: "0.18rem" }}>
                    <span style={{ color: "var(--ink-primary)", fontWeight: 500 }}>• {pt.summary}</span>
                    <span style={{ fontSize: "0.81rem", paddingLeft: "0.75rem" }}>{pt.detail}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="panel" style={{ padding: "1.75rem 1.95rem", display: "grid", gap: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--severity-medium)", fontSize: "0.76rem" }} className="mono">
                <AlertTriangle size={14} aria-hidden="true" />
                <span>DOCUMENTED LIMITATIONS</span>
              </div>

              <ul style={{ display: "grid", gap: "0.5rem", fontSize: "0.86rem", color: "var(--ink-primary)" }}>
                {DOCUMENTED_LIMITATIONS.slice(0, 3).map((lim) => (
                  <li key={lim.title} style={{ display: "grid", gap: "0.15rem" }}>
                    <span>• {lim.title}</span>
                  </li>
                ))}
              </ul>

              <details className="eval-details">
                <summary>Inspect all {DOCUMENTED_LIMITATIONS.length} documented limitations &amp; telemetry details +</summary>
                <ul style={{ display: "grid", gap: "0.6rem", paddingTop: "0.65rem", fontSize: "0.81rem", color: "var(--ink-secondary)", lineHeight: 1.5 }}>
                  {DOCUMENTED_LIMITATIONS.map((lim) => (
                    <li key={lim.title}>
                      <strong style={{ color: "var(--ink-primary)" }}>{lim.title}:</strong> {lim.detail}
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
