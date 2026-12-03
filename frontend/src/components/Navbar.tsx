import { useState } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import { useBoot } from "../context/BootContext";
import { REPO_INFO } from "../data/siteContent";

const NAV_ITEMS = [
  { to: "/product", label: "Product" },
  { to: "/research", label: "Research" },
  { to: "/evaluation", label: "Evaluation" },
  { to: "/architecture", label: "Architecture" },
  { to: "/docs", label: "Docs" },
  { to: "/about", label: "About" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const { triggerLogoBoot } = useBoot();

  const handleLogoClick = () => {
    setMobileOpen(false);
    triggerLogoBoot();
  };

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <button
          type="button"
          className="brand-btn"
          onClick={handleLogoClick}
          aria-label="PipelineGuardian — Return to start"
        >
          <svg width="19" height="19" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <path d="M9 7V25" stroke="#767B82" strokeWidth="1.75" strokeLinecap="round" />
            <path d="M9 16H24" stroke="#FF9F1C" strokeWidth="1.75" strokeLinecap="round" />
            <circle cx="9" cy="7" r="2.3" fill="#F2F2F0" />
            <circle cx="9" cy="16" r="2.5" fill="#FF9F1C" />
            <circle cx="24" cy="16" r="2.3" fill="#FF9F1C" />
            <circle cx="9" cy="25" r="2.3" fill="#9CA0A6" />
          </svg>
          <span>PipelineGuardian</span>
        </button>

        <nav className="nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.to;
            return (
              <NavLink key={item.to} to={item.to} className="nav-link">
                <span>{item.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="nav-active-underline"
                    className="nav-link__indicator"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="nav-actions">
          <a
            href={REPO_INFO.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="nav-github-link"
          >
            <span>GitHub</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
          <Link to="/audit" className="btn btn--primary btn--sm">
            <span>Run Audit</span>
            <ArrowRight size={13} className="btn__arrow" aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-navigation"
          className="mobile-drawer"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink to="/how-it-works" onClick={() => setMobileOpen(false)}>
            How It Works
          </NavLink>
          <NavLink to="/findings" onClick={() => setMobileOpen(false)}>
            Findings Catalog
          </NavLink>
          <div
            style={{
              display: "flex",
              gap: "0.6rem",
              paddingTop: "0.75rem",
              borderTop: "1px solid var(--border-subtle)",
              marginTop: "0.4rem",
            }}
          >
            <a
              href={REPO_INFO.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn--secondary btn--sm"
              style={{ flex: 1 }}
            >
              GitHub
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <Link
              to="/audit"
              className="btn btn--primary btn--sm"
              style={{ flex: 1 }}
              onClick={() => setMobileOpen(false)}
            >
              Run Audit
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
