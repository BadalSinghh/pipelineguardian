import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { REPO_FIXTURES } from "../data/fixtures";
import { CodeBlock } from "./CodeBlock";
import { SeverityBadge } from "./SeverityBadge";

const TRACE_STEPS = ["CODE", "AST", "RULE", "EVIDENCE", "FINDING"] as const;

export function LiveAuditWorkbench() {
  const [selectedId, setSelectedId] = useState(REPO_FIXTURES[0].id);
  const fixture = REPO_FIXTURES.find((f) => f.id === selectedId) ?? REPO_FIXTURES[0];
  const primaryIssue = fixture.expectedReport.issues[0] ?? null;
  const usesLlm = primaryIssue?.confidence === "inferred";

  return (
    <div className="stack" style={{ gap: "1rem" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
        }}
      >
        <div className="tab-strip" role="tablist" aria-label="Pipeline inspection samples">
          {REPO_FIXTURES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === fixture.id}
              className="tab-btn"
              onClick={() => setSelectedId(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-muted)" }}>
          {fixture.shortNote}
        </span>
      </div>

      {/* Wide 3-stage inspection showcase */}
      <div className="workbench">
        <div className="workbench__pane">
          <div
            style={{
              marginBottom: "0.65rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span
              className="mono"
              style={{ fontSize: "0.7rem", color: "var(--ink-muted)", letterSpacing: "0.08em" }}
            >
              INPUT
            </span>
            {fixture.pairedCsvFilename && (
              <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)" }}>
                + {fixture.pairedCsvFilename}
              </span>
            )}
          </div>
          <CodeBlock
            code={fixture.code}
            filename={fixture.filename}
            highlightLine={primaryIssue?.line ?? null}
            highlightTone={primaryIssue?.severity === "medium" ? "medium" : "high"}
            scanKey={fixture.id}
          />
        </div>

        {/* Inspection pipeline trace */}
        <div className="workbench__pipe" aria-label="Inspection pipeline stages">
          {TRACE_STEPS.map((step, i) => {
            const label = usesLlm && step === "RULE" ? "LLM GATE" : step;
            return (
              <div
                key={step}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "0.35rem",
                }}
              >
                <motion.span
                  key={`${fixture.id}-${step}`}
                  initial={{ opacity: 0.35 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.08, duration: 0.22 }}
                  style={{
                    color:
                      i === TRACE_STEPS.length - 1
                        ? "var(--accent)"
                        : i === 1 || i === 2
                        ? "var(--ink-primary)"
                        : "var(--ink-muted)",
                    fontWeight: i === TRACE_STEPS.length - 1 ? 600 : 500,
                  }}
                >
                  {label}
                </motion.span>
                {i < TRACE_STEPS.length - 1 && (
                  <motion.span
                    key={`${fixture.id}-line-${step}`}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ delay: i * 0.08, duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      width: "1px",
                      height: "14px",
                      transformOrigin: "top",
                      background: "var(--border-strong)",
                    }}
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="workbench__pane" aria-live="polite">
          <div
            style={{
              marginBottom: "0.65rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span
              className="mono"
              style={{ fontSize: "0.7rem", color: "var(--ink-muted)", letterSpacing: "0.08em" }}
            >
              FINDING
            </span>
            <Link to="/audit" className="mono" style={{ fontSize: "0.74rem", color: "var(--accent)" }}>
              Open Playground →
            </Link>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={fixture.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {primaryIssue ? (
                <div
                  className="panel--inset"
                  style={{ padding: "1.2rem 1.35rem", display: "grid", gap: "1rem" }}
                >
                  {/* Monochrome metadata header with single restrained severity indicator */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", alignItems: "center" }}>
                    <SeverityBadge severity={primaryIssue.severity} />
                    <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-secondary)" }}>
                      · {primaryIssue.confidence.toUpperCase()} · {primaryIssue.source.toUpperCase()}
                    </span>
                  </div>

                  <div style={{ display: "grid", gap: "0.25rem" }}>
                    <div
                      className="mono"
                      style={{ fontSize: "1rem", fontWeight: 600, color: "var(--ink-primary)" }}
                    >
                      {primaryIssue.check_name}
                    </div>
                    <div className="mono" style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                      {primaryIssue.line ? `Line ${primaryIssue.line}` : "Schema-triggered check"} ·{" "}
                      {primaryIssue.category}
                      {fixture.expectedReport.issues.length > 1
                        ? ` (+${fixture.expectedReport.issues.length - 1} more)`
                        : ""}
                    </div>
                  </div>

                  <div style={{ display: "grid", gap: "0.3rem" }}>
                    <span
                      className="mono"
                      style={{ fontSize: "0.68rem", color: "var(--ink-muted)", letterSpacing: "0.08em" }}
                    >
                      EVIDENCE
                    </span>
                    <code
                      style={{
                        fontSize: "0.8rem",
                        padding: "0.55rem 0.75rem",
                        background: "var(--bg-surface)",
                        border: "1px solid var(--border-subtle)",
                        borderRadius: "var(--radius-tag)",
                        color: "var(--ink-primary)",
                      }}
                    >
                      {primaryIssue.evidence}
                    </code>
                  </div>

                  <div style={{ display: "grid", gap: "0.3rem" }}>
                    <span
                      className="mono"
                      style={{ fontSize: "0.68rem", color: "var(--accent)", letterSpacing: "0.08em" }}
                    >
                      SUGGESTED FIX
                    </span>
                    <p style={{ fontSize: "0.86rem", color: "var(--ink-secondary)", lineHeight: 1.52 }}>
                      {primaryIssue.suggested_fix}
                    </p>
                  </div>

                  <div style={{ paddingTop: "0.25rem" }}>
                    <Link to="/audit" className="btn btn--secondary btn--sm">
                      <span>Inspect in Audit Tool</span>
                      <ArrowRight size={13} className="btn__arrow" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : (
                <div
                  className="panel--inset"
                  style={{
                    padding: "2.25rem 1.4rem",
                    display: "grid",
                    gap: "0.65rem",
                    justifyItems: "start",
                  }}
                >
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.45rem",
                      color: "var(--accent)",
                    }}
                    className="mono"
                  >
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>0 ISSUES DETECTED</span>
                  </div>
                  <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", lineHeight: 1.55 }}>
                    Scaler fitted on <code>X_train</code> after <code>train_test_split</code>; explicit{" "}
                    <code>random_state=42</code> verified.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
