import { Link } from "react-router-dom";
import { REPO_INFO } from "../data/siteContent";

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div style={{ display: "grid", gap: "0.3rem" }}>
          <div className="mono" style={{ fontSize: "0.85rem", fontWeight: 600 }}>
            PipelineGuardian
          </div>
          <p style={{ fontSize: "0.82rem", color: "var(--ink-secondary)", maxWidth: "46ch" }}>
            Automated engineering-correctness auditing for ML notebooks and scripts. Baseline{" "}
            <span className="mono">{REPO_INFO.baselineCommit}</span> ({REPO_INFO.baselineDate}).
          </p>
        </div>

        <nav className="footer__links" aria-label="Footer navigation">
          <Link to="/product">Product</Link>
          <Link to="/how-it-works">How It Works</Link>
          <Link to="/findings">Findings</Link>
          <Link to="/research">Research</Link>
          <Link to="/evaluation">Evaluation</Link>
          <Link to="/architecture">Architecture</Link>
          <Link to="/docs">Docs</Link>
          <Link to="/audit">Audit Playground</Link>
          <a href={REPO_INFO.repoUrl} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
