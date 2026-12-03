import { ArrowUpRight } from "lucide-react";
import { ResearchPaperCard } from "../components/ResearchPaperCard";
import { SectionHeader } from "../components/SectionHeader";
import { REPO_INFO, TECH_STACK } from "../data/siteContent";

export function AboutPage() {
  return (
    <div>
      <section className="section" data-pipeline-stage="research">
        <div className="container stack" style={{ gap: "2.25rem" }}>
          <SectionHeader
            as="h1"
            index="ABOUT"
            title="Software correctness infrastructure for ML pipelines."
            description="Deterministic AST analysis first, conditional LLM reasoning only when schema signals warrant it, and empirical transparency over marketing."
          />

          <div className="grid-2" style={{ alignItems: "start" }}>
            <ResearchPaperCard />

            <article className="panel" style={{ display: "grid", gap: "0.85rem", alignContent: "start" }} data-pipeline-stage="evaluation">
            <span className="eyebrow">Repository &amp; Provenance</span>
            <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>
              Source-verified baseline ({REPO_INFO.baselineCommit})
            </h2>
            <p style={{ fontSize: "0.88rem", color: "var(--ink-secondary)", lineHeight: 1.58 }}>
              Every metric and architecture diagram maps directly to frozen JSON artifacts in{" "}
              <code>eval/</code>, <code>PROJECT_REVIEW.md</code>, and <code>audit/ARCHIVE.md</code>.
            </p>
            <div>
              <a
                href={REPO_INFO.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn--secondary btn--sm"
              >
                <span>Inspect implementation on GitHub</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
          </article>
        </div>

        <div className="stack" style={{ gap: "0.9rem" }} data-pipeline-stage="pipelineguardian">
          <h2 style={{ fontSize: "var(--text-h3)", fontWeight: 600 }}>Technical Stack</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {TECH_STACK.map((item) => (
                  <tr key={item.name}>
                    <td className="mono" style={{ color: "var(--ink-primary)", fontWeight: 500 }}>
                      {item.name}
                    </td>
                    <td>{item.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </section>
    </div>
  );
}
