import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { BootSequence } from "./BootSequence";
import { PipelineBackground } from "./PipelineBackground";
import { usePipeline } from "../context/PipelineContext";

const ROUTE_TITLES: Record<string, string> = {
  "/": "PipelineGuardian — ML Engineering Correctness Auditor",
  "/product": "Product & CLI/API — PipelineGuardian",
  "/how-it-works": "How It Works — PipelineGuardian",
  "/research": "Research Study — PipelineGuardian",
  "/evaluation": "Evaluation Dashboard — PipelineGuardian",
  "/architecture": "System Architecture — PipelineGuardian",
  "/findings": "Findings & Detector Catalog — PipelineGuardian",
  "/docs": "Documentation — PipelineGuardian",
  "/about": "About — PipelineGuardian",
  "/audit": "Audit Playground — PipelineGuardian",
};

export function Layout() {
  const { pathname } = useLocation();
  const { variant, intensity, activeStage, scrollProgress } = usePipeline();

  useEffect(() => {
    document.title =
      ROUTE_TITLES[pathname] ?? "PipelineGuardian — ML Engineering Correctness Auditor";
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);

  return (
    <div className="app-shell">
      <PipelineBackground
        variant={variant}
        intensity={intensity}
        activeStage={activeStage}
        scrollProgress={scrollProgress}
      />
      <BootSequence />
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  );
}
