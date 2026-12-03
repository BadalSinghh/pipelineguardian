import { AnimatePresence, motion } from "motion/react";
import { useBoot } from "../context/BootContext";
import { PipelineBackground } from "./PipelineBackground";

const BOOT_STAGES = ["INPUT", "PARSE", "INSPECT", "EVIDENCE"] as const;

export function BootSequence() {
  const { isBooting, dismissBoot } = useBoot();

  return (
    <AnimatePresence>
      {isBooting && (
        <motion.div
          className="boot-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, filter: "blur(6px)", y: -6 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden="true"
        >
          <PipelineBackground
            variant="home"
            intensity="low"
            activeStage="inspect"
            scrollProgress={0.5}
          />
          <button
            type="button"
            className="boot-skip"
            onClick={dismissBoot}
            tabIndex={-1}
          >
            Skip
          </button>

          <div
            style={{
              position: "relative",
              zIndex: 2,
              display: "grid",
              gap: "1.85rem",
              justifyItems: "center",
              maxWidth: "36rem",
              width: "100%",
            }}
          >
            {/* 0.0s - 1.2s: Thin horizontal pipeline trace activating sequentially */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.45rem",
              }}
            >
              {BOOT_STAGES.map((stage, idx) => (
                <div
                  key={stage}
                  style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}
                >
                  <motion.div
                    initial={{ opacity: 0.15 }}
                    animate={{ opacity: 1 }}
                    transition={{
                      delay: 0.18 + idx * 0.22,
                      duration: 0.26,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="mono"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      fontSize: "0.72rem",
                      letterSpacing: "0.14em",
                      color:
                        idx === BOOT_STAGES.length - 1
                          ? "var(--accent)"
                          : "var(--ink-secondary)",
                    }}
                  >
                    <motion.span
                      initial={{ scale: 0.5, opacity: 0.3 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.2 + idx * 0.22, duration: 0.22 }}
                      style={{
                        width: "5px",
                        height: "5px",
                        borderRadius: "50%",
                        background:
                          idx === BOOT_STAGES.length - 1
                            ? "var(--accent)"
                            : "var(--ink-secondary)",
                      }}
                    />
                    {stage}
                  </motion.div>

                  {idx < BOOT_STAGES.length - 1 && (
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        delay: 0.26 + idx * 0.22,
                        duration: 0.2,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{
                        display: "inline-block",
                        width: "26px",
                        height: "1px",
                        transformOrigin: "left",
                        background: "var(--border-strong)",
                      }}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* 1.2s - 1.8s: Traces resolve into minimal mark + PipelineGuardian */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.15, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              style={{
                display: "grid",
                gap: "0.55rem",
                justifyItems: "center",
                textAlign: "center",
              }}
            >
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
                <path d="M10 7V25" stroke="rgba(242,242,240,0.3)" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M10 16H23" stroke="#FF9F1C" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="10" cy="7" r="2.2" fill="#F2F2F0" />
                <circle cx="10" cy="16" r="2.4" fill="#FF9F1C" />
                <circle cx="23" cy="16" r="2.2" fill="#FF9F1C" />
                <circle cx="10" cy="25" r="2.2" fill="#9CA0A6" />
              </svg>

              <div
                className="display-font"
                style={{
                  fontSize: "clamp(1.75rem, 1.4rem + 1.4vw, 2.5rem)",
                  fontWeight: 700,
                  letterSpacing: "-0.038em",
                  color: "var(--ink-primary)",
                }}
              >
                PipelineGuardian
              </div>

              <div
                className="mono"
                style={{
                  fontSize: "0.7rem",
                  letterSpacing: "0.16em",
                  color: "var(--accent)",
                }}
              >
                ML ENGINEERING CORRECTNESS
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
