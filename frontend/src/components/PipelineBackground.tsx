import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { PipelineIntensity, PipelineVariant } from "../context/PipelineContext";

interface PipelineNode {
  id: string;
  stage: string;
  label: string;
  x: number;
  y: number;
  align?: "start" | "end";
  hideOnMobile?: boolean;
}

interface PipelineEdge {
  id: string;
  d: string;
  signalDur?: string;
  signalDelay?: string;
  hideOnMobile?: boolean;
}

interface VariantSpec {
  edges: PipelineEdge[];
  nodes: PipelineNode[];
}

const OPACITY_SCALE: Record<
  PipelineIntensity,
  { line: number; node: number; label: number; signal: number; activeNode: number }
> = {
  subtle: { line: 0.026, node: 0.11, label: 0.15, signal: 0.24, activeNode: 0.56 },
  low: { line: 0.055, node: 0.22, label: 0.30, signal: 0.48, activeNode: 0.85 },
  medium: { line: 0.082, node: 0.28, label: 0.38, signal: 0.60, activeNode: 0.92 },
  high: { line: 0.11, node: 0.35, label: 0.48, signal: 0.72, activeNode: 1 },
};

const VARIANT_SPECS: Record<PipelineVariant, VariantSpec> = {
  home: {
    edges: [
      { id: "h-left-spine", d: "M 24 64 L 24 836", signalDur: "7.2s", signalDelay: "0s" },
      { id: "h-right-spine", d: "M 1416 64 L 1416 836", signalDur: "7.8s", signalDelay: "2.4s", hideOnMobile: true },
      { id: "h-top-bridge", d: "M 24 190 C 24 245, 96 250, 145 250", hideOnMobile: true },
      { id: "h-bot-bridge", d: "M 1416 670 C 1416 720, 1344 725, 1295 725", hideOnMobile: true },
    ],
    nodes: [
      { id: "h-code", stage: "code", label: "CODE", x: 24, y: 128, align: "start" },
      { id: "h-inspect", stage: "inspect", label: "INSPECT", x: 24, y: 310, align: "start" },
      { id: "h-rules", stage: "catches", label: "RULES", x: 24, y: 500, align: "start" },
      { id: "h-evidence", stage: "evaluation", label: "EVIDENCE", x: 1416, y: 420, align: "end", hideOnMobile: true },
      { id: "h-finding", stage: "paper", label: "FINDING", x: 1416, y: 695, align: "end", hideOnMobile: true },
    ],
  },
  product: {
    edges: [
      { id: "p-right", d: "M 1412 88 L 1412 810", signalDur: "6.0s", signalDelay: "0s" },
      { id: "p-left-ref", d: "M 24 150 L 24 760", hideOnMobile: true },
      { id: "p-branch", d: "M 1412 310 C 1384 310, 1372 345, 1372 430 C 1372 515, 1384 550, 1412 550", hideOnMobile: true },
    ],
    nodes: [
      { id: "p-source", stage: "source", label: "SOURCE", x: 1412, y: 165, align: "end" },
      { id: "p-parse", stage: "parse", label: "PARSE", x: 1412, y: 345, align: "end" },
      { id: "p-inspect", stage: "inspect", label: "INSPECT", x: 1412, y: 530, align: "end" },
      { id: "p-report", stage: "report", label: "REPORT", x: 1412, y: 720, align: "end" },
    ],
  },
  "how-it-works": {
    edges: [
      { id: "hw-left", d: "M 24 95 L 24 805", signalDur: "6.6s", signalDelay: "0s" },
      { id: "hw-branch", d: "M 24 360 C 56 360, 56 430, 56 510 C 56 590, 24 600, 24 670", signalDur: "7.4s", signalDelay: "2.1s", hideOnMobile: true },
      { id: "hw-right", d: "M 1414 180 L 1414 730", hideOnMobile: true },
    ],
    nodes: [
      { id: "hw-cells", stage: "parse", label: "CELLS", x: 24, y: 165, align: "start" },
      { id: "hw-rules", stage: "rules", label: "RULES", x: 24, y: 350, align: "start" },
      { id: "hw-schema", stage: "schema", label: "SCHEMA", x: 1414, y: 505, align: "end", hideOnMobile: true },
      { id: "hw-issue", stage: "issue", label: "ISSUE", x: 24, y: 705, align: "start" },
    ],
  },
  research: {
    edges: [
      { id: "r-left", d: "M 22 95 L 22 805", signalDur: "6.4s", signalDelay: "0s" },
      { id: "r-right", d: "M 1418 110 L 1418 790", signalDur: "7.2s", signalDelay: "1.8s", hideOnMobile: true },
      { id: "r-converge", d: "M 1418 285 C 1384 315, 1384 355, 1384 415 L 1384 620 C 1384 675, 1418 690, 1418 730", hideOnMobile: true },
    ],
    nodes: [
      { id: "r-rule", stage: "rule", label: "RULE", x: 22, y: 155, align: "start" },
      { id: "r-context", stage: "context", label: "CONTEXT", x: 1418, y: 245, align: "end", hideOnMobile: true },
      { id: "r-reason", stage: "reasoning", label: "REASON", x: 22, y: 410, align: "start" },
      { id: "r-pred", stage: "prediction", label: "PREDICTION", x: 1384, y: 495, align: "end", hideOnMobile: true },
      { id: "r-evid", stage: "evidence", label: "EVIDENCE", x: 22, y: 690, align: "start" },
      { id: "r-truth", stage: "truth", label: "GROUND TRUTH", x: 1418, y: 745, align: "end", hideOnMobile: true },
    ],
  },
  evaluation: {
    edges: [
      { id: "e-left", d: "M 24 100 L 24 800", hideOnMobile: true },
      { id: "e-right", d: "M 1414 95 L 1414 810", signalDur: "6.2s", signalDelay: "0s" },
      { id: "e-ticks", d: "M 1400 240 H 1414 M 1400 410 H 1414 M 1400 580 H 1414 M 1400 750 H 1414", hideOnMobile: true },
    ],
    nodes: [
      { id: "e-find", stage: "finding", label: "FINDING", x: 1414, y: 240, align: "end" },
      { id: "e-gt", stage: "truth", label: "TRUTH", x: 1414, y: 410, align: "end" },
      { id: "e-pred", stage: "prediction", label: "PREDICT", x: 1414, y: 580, align: "end" },
      { id: "e-met", stage: "metric", label: "METRIC", x: 1414, y: 750, align: "end" },
    ],
  },
  architecture: {
    edges: [
      { id: "a-spine-l", d: "M 22 74 L 22 826", signalDur: "5.8s", signalDelay: "0s" },
      { id: "a-spine-r", d: "M 1418 74 L 1418 826", signalDur: "6.4s", signalDelay: "1.6s", hideOnMobile: true },
      {
        id: "a-branch-l",
        d: "M 22 210 C 56 210, 56 255, 56 325 L 56 575 C 56 645, 22 670, 22 715",
        signalDur: "7.5s",
        signalDelay: "2.6s",
        hideOnMobile: true,
      },
      {
        id: "a-branch-r",
        d: "M 1418 210 C 1384 210, 1384 255, 1384 325 L 1384 575 C 1384 645, 1418 670, 1418 715",
        hideOnMobile: true,
      },
    ],
    nodes: [
      { id: "a-src", stage: "source", label: "SOURCE", x: 22, y: 145, align: "start" },
      { id: "a-ast", stage: "ast", label: "AST", x: 1418, y: 270, align: "end", hideOnMobile: true },
      { id: "a-insp", stage: "inspection", label: "INSPECT", x: 22, y: 465, align: "start" },
      { id: "a-ctx", stage: "context", label: "CONTEXT", x: 1384, y: 465, align: "end", hideOnMobile: true },
      { id: "a-evid", stage: "evidence", label: "EVIDENCE", x: 1418, y: 660, align: "end", hideOnMobile: true },
      { id: "a-find", stage: "finding", label: "FINDING", x: 22, y: 760, align: "start" },
    ],
  },
  findings: {
    edges: [
      { id: "f-left", d: "M 22 105 L 22 795", signalDur: "6.8s", signalDelay: "0.4s" },
      { id: "f-right", d: "M 1418 150 L 1418 760", hideOnMobile: true },
    ],
    nodes: [
      { id: "f-det", stage: "detector", label: "RULE", x: 22, y: 210, align: "start" },
      { id: "f-trig", stage: "trigger", label: "SIGNAL", x: 22, y: 455, align: "start" },
      { id: "f-ev", stage: "evidence", label: "ISSUE", x: 22, y: 695, align: "start" },
    ],
  },
  docs: {
    edges: [
      { id: "d-left", d: "M 20 90 L 20 810", signalDur: "8.0s", signalDelay: "1.2s" },
      { id: "d-right", d: "M 1420 110 L 1420 790", hideOnMobile: true },
    ],
    nodes: [
      { id: "d-spec", stage: "parse", label: "SPEC", x: 20, y: 205, align: "start" },
      { id: "d-schema", stage: "evidence", label: "SCHEMA", x: 20, y: 650, align: "start" },
    ],
  },
  about: {
    edges: [
      { id: "ab-left", d: "M 24 115 L 24 785", signalDur: "7.2s", signalDelay: "0s" },
      { id: "ab-right", d: "M 1416 160 L 1416 740", hideOnMobile: true },
    ],
    nodes: [
      { id: "ab-res", stage: "research", label: "RESEARCH", x: 24, y: 185, align: "start" },
      { id: "ab-proto", stage: "prototype", label: "BUILD", x: 24, y: 375, align: "start" },
      { id: "ab-eval", stage: "evaluation", label: "EVAL", x: 24, y: 565, align: "start" },
      { id: "ab-pg", stage: "pipelineguardian", label: "SYSTEM", x: 24, y: 730, align: "start" },
    ],
  },
  audit: {
    edges: [
      { id: "au-left", d: "M 22 88 L 22 815", signalDur: "5.2s", signalDelay: "0s" },
      { id: "au-right", d: "M 1418 88 L 1418 815", signalDur: "6.4s", signalDelay: "1.8s", hideOnMobile: true },
    ],
    nodes: [
      { id: "au-up", stage: "upload", label: "", x: 22, y: 155 },
      { id: "au-parse", stage: "parse", label: "", x: 22, y: 310 },
      { id: "au-rule", stage: "rule", label: "", x: 22, y: 465 },
      { id: "au-ev", stage: "evidence", label: "", x: 22, y: 620 },
      { id: "au-find", stage: "finding", label: "", x: 22, y: 775 },
    ],
  },
};

function useIsCompactViewport() {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setCompact(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return compact;
}

export interface PipelineBackgroundProps {
  variant: PipelineVariant;
  intensity?: PipelineIntensity;
  activeStage?: string | null;
  scrollProgress?: number;
  compact?: boolean;
}

export function PipelineBackground({
  variant,
  intensity = "low",
  activeStage,
  scrollProgress = 0,
  compact,
}: PipelineBackgroundProps) {
  const prefersReduced = useReducedMotion();
  const autoCompact = useIsCompactViewport();
  const isMobile = compact ?? autoCompact;

  const spec = VARIANT_SPECS[variant] ?? VARIANT_SPECS.home;
  const weights = OPACITY_SCALE[intensity];

  const visibleEdges = spec.edges.filter((e) => !(isMobile && e.hideOnMobile));
  const visibleNodes = spec.nodes.filter((n) => !(isMobile && n.hideOnMobile));

  // Subtle vertical scroll-linked signal bead along the primary spine
  const primarySpineX = visibleNodes[0]?.x ?? 24;
  const scrollDotY = 92 + Math.min(1, Math.max(0, scrollProgress)) * 710;

  return (
    <div className="pipeline-bg-canvas" aria-hidden="true">
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="pipeline-bg-svg"
      >
        <defs>
          {/* Soft center vignette keeping text/content completely unobstructed */}
          <radialGradient id="global-pipeline-center-dampen" cx="50%" cy="48%" r="48%">
            <stop offset="0%" stopColor="#0F1012" stopOpacity="0.88" />
            <stop offset="68%" stopColor="#0F1012" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#0F1012" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Base faint schematic paths */}
        {visibleEdges.map((edge) => (
          <g key={edge.id}>
            <path
              d={edge.d}
              fill="none"
              stroke={`rgba(242, 242, 240, ${weights.line})`}
              strokeWidth="1"
            />
            {!prefersReduced && edge.signalDur && (
              <>
                <motion.path
                  d={edge.d}
                  fill="none"
                  stroke={`rgba(255, 159, 28, ${weights.signal * 0.42})`}
                  strokeWidth="1.1"
                  strokeDasharray="16 260"
                  initial={{ strokeDashoffset: 276 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{
                    duration: parseFloat(edge.signalDur),
                    repeat: Infinity,
                    ease: "linear",
                    delay: parseFloat(edge.signalDelay ?? "0"),
                  }}
                />
                {/* Tiny traveling schematic pulse point */}
                {!isMobile && (
                  <circle r="1.9" fill="#FF9F1C" opacity="0">
                    <animateMotion
                      dur={edge.signalDur}
                      begin={edge.signalDelay ?? "0s"}
                      repeatCount="indefinite"
                      path={edge.d}
                    />
                    <animate
                      attributeName="opacity"
                      values={`0;${weights.signal};${weights.signal};0`}
                      keyTimes="0;0.14;0.86;1"
                      dur={edge.signalDur}
                      begin={edge.signalDelay ?? "0s"}
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
              </>
            )}
          </g>
        ))}

        {/* Scroll-linked position marker on primary margin spine */}
        {scrollProgress > 0.01 && (
          <circle
            cx={primarySpineX}
            cy={scrollDotY}
            r="2"
            fill="#FF9F1C"
            opacity={weights.signal * 0.72}
          />
        )}

        {/* Stage nodes & subtle uppercase monospace labels */}
        {visibleNodes.map((node) => {
          const isActive = activeStage === node.stage;
          const dx = node.align === "end" ? -8 : 8;

          return (
            <g key={node.id}>
              {isActive && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="6"
                  fill="none"
                  stroke="#FF9F1C"
                  strokeWidth="1"
                  opacity={weights.activeNode * 0.34}
                />
              )}
              <circle
                cx={node.x}
                cy={node.y}
                r={isActive ? 2.8 : 2}
                fill={isActive ? "#FF9F1C" : `rgba(242, 242, 240, ${weights.node})`}
                opacity={isActive ? weights.activeNode : 1}
              />
              {!isMobile && (
                <text
                  x={node.x + dx}
                  y={node.y + 3}
                  textAnchor={node.align ?? "start"}
                  fill={
                    isActive
                      ? `rgba(255, 159, 28, ${Math.min(0.75, weights.label * 1.9)})`
                      : `rgba(156, 160, 166, ${weights.label})`
                  }
                  fontFamily="'IBM Plex Mono', monospace"
                  fontSize="8.5"
                  letterSpacing="1.35"
                >
                  {node.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Content readability shield */}
        <rect x="0" y="0" width="1440" height="900" fill="url(#global-pipeline-center-dampen)" />
      </svg>
    </div>
  );
}

export interface PipelineTraceStep {
  id: string;
  label: string;
}

interface PipelineTraceBarProps {
  steps: readonly PipelineTraceStep[];
  activeStepId: string | null;
  completedStepIds?: string[];
  failedStepId?: string | null;
  animated?: boolean;
  compact?: boolean;
}

/**
 * Shared inline pipeline stage trace used across route loading fallbacks,
 * boot transitions, and live FastAPI audit execution stages.
 */
export function PipelineTraceBar({
  steps,
  activeStepId,
  completedStepIds = [],
  failedStepId = null,
  animated = true,
  compact = false,
}: PipelineTraceBarProps) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      className={`pipeline-trace-bar ${compact ? "pipeline-trace-bar--compact" : ""}`}
      role="status"
      aria-live="polite"
    >
      {steps.map((step, idx) => {
        const isFailed = failedStepId === step.id;
        const isActive = activeStepId === step.id;
        const isDone = completedStepIds.includes(step.id);

        return (
          <div key={step.id} className="pipeline-trace-item">
            <span
              className={`pipeline-trace-node mono ${
                isFailed
                  ? "pipeline-trace-node--fail"
                  : isActive
                  ? "pipeline-trace-node--active"
                  : isDone
                  ? "pipeline-trace-node--done"
                  : ""
              }`}
            >
              <motion.span
                className="pipeline-trace-dot"
                animate={
                  !prefersReduced && animated && isActive
                    ? { scale: [1, 1.35, 1], opacity: [0.75, 1, 0.75] }
                    : { scale: 1, opacity: 1 }
                }
                transition={
                  !prefersReduced && animated && isActive
                    ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
                    : { duration: 0.2 }
                }
              />
              <span>{step.label}</span>
            </span>

            {idx < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`pipeline-trace-link ${
                  isDone || isActive ? "pipeline-trace-link--lit" : ""
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Subtle vertical hairline bridge visually linking sequential page sections
 * along the center axis into one continuous pipeline.
 */
export function SectionPipelineBridge({ active = false }: { active?: boolean }) {
  return (
    <div className="section-bridge" aria-hidden="true">
      <span className="section-bridge__line" />
      <span className={`section-bridge__node ${active ? "section-bridge__node--active" : ""}`} />
      <span className="section-bridge__line" />
    </div>
  );
}
