import type { Confidence, Severity } from "../types/audit";

const DOT_COLORS: Record<Severity, string> = {
  high: "var(--severity-high)",
  medium: "var(--severity-medium)",
  low: "var(--severity-low)",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span className={`badge badge--${severity}`}>
      <span
        className="severity-dot"
        style={{ background: DOT_COLORS[severity] }}
        aria-hidden="true"
      />
      {severity}
    </span>
  );
}

export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  return <span className={`badge badge--${confidence}`}>{confidence}</span>;
}

export function ScopeBadge({ scope }: { scope: "production" | "research_only" }) {
  return (
    <span className={`badge ${scope === "production" ? "badge--deterministic" : "badge--neutral"}`}>
      {scope === "production" ? "Production" : "Research Harness"}
    </span>
  );
}
