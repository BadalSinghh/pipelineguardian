import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, FileCode2, MapPin, Wrench } from "lucide-react";
import type { AuditReport, Issue } from "../types/audit";
import { CodeBlock } from "./CodeBlock";
import { SeverityBadge } from "./SeverityBadge";

const SEVERITY_RANK: Record<string, number> = { high: 0, medium: 1, low: 2 };

interface FindingViewerProps {
  report: AuditReport;
  sourceCode?: string | null;
  architectureLabel?: string;
}

export function FindingViewer({ report, sourceCode, architectureLabel }: FindingViewerProps) {
  const sortedIssues = [...report.issues].sort(
    (a, b) => (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9)
  );
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    setSelectedIndex(0);
  }, [report]);

  const activeIssue: Issue | undefined = sortedIssues[selectedIndex];
  const hasSkipped = report.tools_skipped.length > 0;
  const hasFindings = sortedIssues.length > 0;

  const counts = {
    high: sortedIssues.filter((i) => i.severity === "high").length,
    medium: sortedIssues.filter((i) => i.severity === "medium").length,
    low: sortedIssues.filter((i) => i.severity === "low").length,
  };

  return (
    <div style={{ display: "grid", gap: "1.35rem" }}>
      {/* 1. Audit Status + 2. Selected Architecture + 3. Severity Counts */}
      <div
        className="panel"
        style={{
          padding: "1.25rem 1.55rem",
          display: "flex",
          flexWrap: "wrap",
          gap: "1rem 2rem",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.95rem 1.5rem", alignItems: "center" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.55rem" }}>
            {hasFindings ? (
              <AlertTriangle size={16} style={{ color: "var(--severity-high)" }} aria-hidden="true" />
            ) : hasSkipped ? (
              <AlertTriangle size={16} style={{ color: "var(--severity-medium)" }} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={16} style={{ color: "var(--status-pass)" }} aria-hidden="true" />
            )}
            <span style={{ fontWeight: 600, fontSize: "0.94rem", color: "var(--ink-primary)" }}>
              {hasFindings
                ? `${sortedIssues.length} ${sortedIssues.length === 1 ? "finding" : "findings"} detected`
                : hasSkipped
                ? "Partial audit completed — 0 findings from executed checks"
                : "Audit completed cleanly — 0 findings"}
            </span>
          </div>

          {architectureLabel && (
            <span className="mono" style={{ fontSize: "0.75rem", color: "var(--accent)" }}>
              {architectureLabel}
            </span>
          )}

          <span className="mono" style={{ fontSize: "0.75rem", color: "var(--ink-secondary)" }}>
            target: {report.source_path}
          </span>
        </div>

        <div style={{ display: "flex", gap: "1rem" }} className="mono">
          <span style={{ fontSize: "0.78rem", color: counts.high > 0 ? "var(--severity-high)" : "var(--ink-muted)" }}>
            {counts.high} high
          </span>
          <span style={{ fontSize: "0.78rem", color: counts.medium > 0 ? "var(--severity-medium)" : "var(--ink-muted)" }}>
            {counts.medium} medium
          </span>
          <span style={{ fontSize: "0.78rem", color: counts.low > 0 ? "var(--ink-secondary)" : "var(--ink-muted)" }}>
            {counts.low} low
          </span>
        </div>
      </div>

      {/* 4. Findings & Supporting Evidence */}
      {!hasFindings ? (
        <div
          className="panel"
          style={{
            padding: "2.25rem 2rem",
            display: "grid",
            gap: "0.75rem",
            justifyItems: "center",
            textAlign: "center",
          }}
        >
          {hasSkipped ? (
            <AlertTriangle size={24} style={{ color: "var(--severity-medium)" }} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={24} style={{ color: "var(--status-pass)" }} aria-hidden="true" />
          )}
          <h3 style={{ fontSize: "1.06rem", fontWeight: 600 }}>
            {hasSkipped
              ? "No findings emitted by executed detectors (some checks skipped)"
              : "No findings in executed audit scope"}
          </h3>
          <p className="prose" style={{ fontSize: "0.88rem", maxWidth: "60ch" }}>
            {hasSkipped
              ? `Executed ${report.tools_run.join(", ") || "none"}. However, ${report.tools_skipped.length} ${report.tools_skipped.length === 1 ? "check was" : "checks were"} skipped, so coverage is partial — review execution details below.`
              : "All checks configured for this architecture completed without emitting deterministic leakage, reproducibility, or validation findings."}
          </p>
        </div>
      ) : (
        <div className="ide-viewer">
          <div className="ide-viewer__sidebar" role="listbox" aria-label="Audit findings list">
            <div
              className="mono"
              style={{
                padding: "0.75rem 1rem",
                fontSize: "0.74rem",
                color: "var(--ink-muted)",
                borderBottom: "1px solid var(--border-subtle)",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              {sortedIssues.length} {sortedIssues.length === 1 ? "finding" : "findings"}
            </div>

            {sortedIssues.map((issue, idx) => {
              const isSelected = idx === selectedIndex;
              const locLabel =
                issue.line !== null
                  ? `line ${issue.line}${issue.cell !== null ? ` · cell ${issue.cell}` : ""}`
                  : "file-level";

              return (
                <button
                  key={`${issue.check_name}-${issue.line ?? "na"}-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className="finding-row"
                  onClick={() => setSelectedIndex(idx)}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
                    <SeverityBadge severity={issue.severity} />
                    <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                      {locLabel}
                    </span>
                  </div>
                  <div className="mono" style={{ fontSize: "0.82rem", color: "var(--ink-primary)", fontWeight: 500 }}>
                    {issue.check_name}
                  </div>
                  <div className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-secondary)" }}>
                    {issue.category} · {issue.confidence}
                  </div>
                </button>
              );
            })}
          </div>

          {activeIssue && (
            <div className="ide-viewer__detail" aria-live="polite">
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", alignItems: "center" }}>
                <SeverityBadge severity={activeIssue.severity} />
                <span className="mono" style={{ fontSize: "0.73rem", color: "var(--ink-secondary)" }}>
                  · {activeIssue.confidence.toUpperCase()} · {activeIssue.category.toUpperCase()} ·{" "}
                  {activeIssue.source.toUpperCase()}
                </span>
              </div>

              <div style={{ display: "grid", gap: "0.4rem" }}>
                <h3 className="mono" style={{ fontSize: "1.08rem", fontWeight: 600 }}>
                  {activeIssue.check_name}
                </h3>
                <p style={{ color: "var(--ink-primary)", fontSize: "0.95rem", lineHeight: 1.55 }}>
                  {activeIssue.message}
                </p>
              </div>

              <div className="grid-2" style={{ gap: "0.95rem" }}>
                <div className="panel--inset" style={{ padding: "0.95rem 1.1rem", display: "grid", gap: "0.35rem" }}>
                  <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                    <FileCode2 size={13} aria-hidden="true" /> EVIDENCE
                  </span>
                  <code style={{ fontSize: "0.82rem", color: "var(--ink-primary)", wordBreak: "break-word" }}>
                    {activeIssue.evidence}
                  </code>
                </div>

                <div className="panel--inset" style={{ padding: "0.95rem 1.1rem", display: "grid", gap: "0.35rem" }}>
                  <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                    <MapPin size={13} aria-hidden="true" /> LOCATION
                  </span>
                  <span className="mono" style={{ fontSize: "0.82rem", color: "var(--ink-primary)" }}>
                    {activeIssue.line !== null
                      ? `Line ${activeIssue.line}${activeIssue.cell !== null ? ` (Notebook Cell ${activeIssue.cell})` : ""}`
                      : "File-wide / schema-level"}
                  </span>
                </div>
              </div>

              <div className="note-box" style={{ display: "grid", gap: "0.35rem" }}>
                <span className="mono" style={{ fontSize: "0.72rem", color: "var(--accent)", display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <Wrench size={13} aria-hidden="true" /> SUGGESTED FIX
                </span>
                <p style={{ color: "var(--ink-primary)", fontSize: "0.88rem", lineHeight: 1.55 }}>
                  {activeIssue.suggested_fix}
                </p>
              </div>

              {sourceCode && (
                <div style={{ display: "grid", gap: "0.45rem" }}>
                  <span className="mono" style={{ fontSize: "0.73rem", color: "var(--ink-muted)" }}>
                    SOURCE CONTEXT {activeIssue.line ? `(HIGHLIGHTING LINE ${activeIssue.line})` : ""}
                  </span>
                  <CodeBlock
                    code={sourceCode}
                    filename={report.source_path}
                    highlightLine={activeIssue.line}
                    highlightTone={activeIssue.severity === "medium" ? "medium" : "high"}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. Secondary Execution Details (Executed & Skipped Checks) */}
      <div
        className="panel--inset"
        style={{
          padding: "1rem 1.35rem",
          display: "grid",
          gap: "0.55rem",
          fontSize: "0.77rem",
        }}
      >
        <div className="mono" style={{ color: "var(--ink-secondary)" }}>
          <span style={{ color: "var(--ink-muted)" }}>ran: </span>
          {report.tools_run.join(", ") || "none"}
        </div>
        {hasSkipped && (
          <div className="mono" style={{ color: "var(--severity-medium)" }}>
            <span style={{ color: "var(--ink-muted)" }}>skipped: </span>
            {report.tools_skipped.join(" · ")}
          </div>
        )}
      </div>
    </div>
  );
}
