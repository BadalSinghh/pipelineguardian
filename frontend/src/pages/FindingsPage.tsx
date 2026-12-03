import { useState } from "react";
import { SectionHeader } from "../components/SectionHeader";
import { ConfidenceBadge, ScopeBadge, SeverityBadge } from "../components/SeverityBadge";
import { DETECTORS } from "../data/detectors";

export function FindingsPage() {
  const [scopeFilter, setScopeFilter] = useState<"all" | "production" | "research_only">("all");

  const filtered = DETECTORS.filter((d) =>
    scopeFilter === "all" ? true : d.scope === scopeFilter
  );

  return (
    <section className="section" data-pipeline-stage="detector">
      <div className="container" style={{ display: "grid", gap: "2rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem" }}>
          <SectionHeader
            as="h1"
            index="FINDINGS & DETECTOR CATALOG"
            title="Every check, trigger rule, and Issue payload."
            description="Complete inventory of detectors implemented across pipelineguardian/tools/, explicitly distinguishing active production checks from research-harness-only detectors."
          />

          <div className="tab-strip" role="tablist" aria-label="Filter detectors by scope">
            <button
              type="button"
              role="tab"
              aria-selected={scopeFilter === "all"}
              className="tab-btn"
              onClick={() => setScopeFilter("all")}
            >
              All ({DETECTORS.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scopeFilter === "production"}
              className="tab-btn"
              onClick={() => setScopeFilter("production")}
            >
              Production (4)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scopeFilter === "research_only"}
              className="tab-btn"
              onClick={() => setScopeFilter("research_only")}
            >
              Research Only (2)
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gap: "1.25rem" }}>
          {filtered.map((det) => (
            <article key={det.id} className="panel" style={{ display: "grid", gap: "1rem" }}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.6rem" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", alignItems: "center" }}>
                  <ScopeBadge scope={det.scope} />
                  <SeverityBadge severity={det.severity} />
                  <ConfidenceBadge confidence={det.confidence} />
                  <span className="badge badge--neutral">{det.category}</span>
                </div>
                <code className="mono" style={{ fontSize: "0.76rem", color: "var(--accent)" }}>
                  {det.module}
                </code>
              </div>

              <div style={{ display: "grid", gap: "0.35rem" }}>
                <h2 style={{ fontSize: "1.15rem", fontWeight: 600 }}>{det.title}</h2>
                <p style={{ color: "var(--ink-secondary)", fontSize: "0.9rem", lineHeight: 1.58 }}>
                  {det.summary}
                </p>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Check Name</th>
                      <th>Trigger Logic &amp; Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {det.checks.map((chk) => (
                      <tr key={chk.check_name}>
                        <td className="num" style={{ color: "var(--ink-primary)", fontWeight: 500 }}>
                          {chk.check_name}
                        </td>
                        <td style={{ fontSize: "0.85rem" }}>
                          <div>{chk.trigger}</div>
                          {chk.limitation && (
                            <div style={{ marginTop: "0.3rem", color: "var(--severity-medium)", fontSize: "0.8rem" }}>
                              Limitation: {chk.limitation}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="panel--inset" style={{ padding: "0.85rem 1rem", display: "grid", gap: "0.35rem" }}>
                <span className="mono" style={{ fontSize: "0.72rem", color: "var(--ink-muted)" }}>
                  EXAMPLE EMITTED ISSUE
                </span>
                <div className="mono" style={{ fontSize: "0.8rem", color: "var(--ink-primary)" }}>
                  [{det.sampleIssue.severity.toUpperCase()}] {det.sampleIssue.check_name} —{" "}
                  <span style={{ color: "var(--ink-secondary)" }}>{det.sampleIssue.evidence}</span>
                </div>
                <p style={{ fontSize: "0.84rem", color: "var(--ink-secondary)" }}>
                  {det.sampleIssue.message}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
