import { motion, useReducedMotion } from "motion/react";

export function HeroPipelineBackdrop() {
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {/* Ultra-faint technical pipeline paths behind the centered hero */}
      <svg
        viewBox="0 0 1440 760"
        preserveAspectRatio="xMidYMid slice"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          opacity: 0.72,
        }}
      >
        <defs>
          <radialGradient id="hero-vignette" cx="50%" cy="50%" r="42%">
            <stop offset="0%" stopColor="#0F1012" stopOpacity="0.92" />
            <stop offset="65%" stopColor="#0F1012" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#0F1012" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Central vertical spine: NOTEBOOK -> PARSER -> INSPECTOR -> EVIDENCE -> FINDING */}
        <line
          x1="720"
          y1="40"
          x2="720"
          y2="720"
          stroke="rgba(242,242,240,0.08)"
          strokeWidth="1"
        />

        {/* Upper branch to LEAK / SEED / SCHEMA */}
        <path
          d="M720 220 C720 265, 290 255, 290 315 L290 455 C290 510, 720 495, 720 555"
          fill="none"
          stroke="rgba(242,242,240,0.085)"
          strokeWidth="1"
        />
        <path
          d="M720 220 C720 265, 1150 255, 1150 315 L1150 455 C1150 510, 720 495, 720 555"
          fill="none"
          stroke="rgba(242,242,240,0.085)"
          strokeWidth="1"
        />

        {/* Outer technical reference rails */}
        <path
          d="M120 120 L120 640 M1320 120 L1320 640"
          stroke="rgba(242,242,240,0.04)"
          strokeWidth="1"
          strokeDasharray="3 8"
        />

        {/* Subtle flowing data pulses along the pipeline paths */}
        {!prefersReduced && (
          <>
            <motion.path
              d="M720 40 L720 720"
              fill="none"
              stroke="rgba(255,159,28,0.40)"
              strokeWidth="1.25"
              strokeDasharray="24 220"
              initial={{ strokeDashoffset: 244 }}
              animate={{ strokeDashoffset: 0 }}
              transition={{ duration: 6.5, repeat: Infinity, ease: "linear" }}
            />
            <motion.path
              d="M720 220 C720 265, 290 255, 290 315 L290 455 C290 510, 720 495, 720 555"
              fill="none"
              stroke="rgba(255,159,28,0.34)"
              strokeWidth="1.2"
              strokeDasharray="18 260"
              initial={{ strokeDashoffset: 278 }}
              animate={{ strokeDashoffset: 0 }}
              transition={{ duration: 7.8, repeat: Infinity, ease: "linear", delay: 0.8 }}
            />
            <motion.path
              d="M720 220 C720 265, 1150 255, 1150 315 L1150 455 C1150 510, 720 495, 720 555"
              fill="none"
              stroke="rgba(255,159,28,0.34)"
              strokeWidth="1.2"
              strokeDasharray="18 260"
              initial={{ strokeDashoffset: 278 }}
              animate={{ strokeDashoffset: 0 }}
              transition={{ duration: 7.8, repeat: Infinity, ease: "linear", delay: 2.2 }}
            />
          </>
        )}

        {/* Pipeline nodes & tiny technical labels */}
        {[
          { x: 720, y: 74, label: "NOTEBOOK / .PY", align: "start", dx: 12 },
          { x: 720, y: 145, label: "PARSER · AST", align: "start", dx: 12 },
          { x: 290, y: 385, label: "LEAKAGE", align: "end", dx: -12 },
          { x: 1150, y: 385, label: "SCHEMA · SEED", align: "start", dx: 12 },
          { x: 720, y: 615, label: "EVIDENCE", align: "start", dx: 12 },
          { x: 720, y: 685, label: "TYPED FINDING", align: "start", dx: 12, accent: true },
        ].map((n) => (
          <g key={n.label}>
            <circle
              cx={n.x}
              cy={n.y}
              r={n.accent ? 3.5 : 2.5}
              fill={n.accent ? "#FF9F1C" : "rgba(242,242,240,0.34)"}
            />
            <text
              x={n.x + n.dx}
              y={n.y + 3}
              textAnchor={n.align as "start" | "end"}
              fill={n.accent ? "rgba(255,159,28,0.72)" : "rgba(156,160,166,0.45)"}
              fontFamily="'IBM Plex Mono', monospace"
              fontSize="10"
              letterSpacing="1.6"
            >
              {n.label}
            </text>
          </g>
        ))}

        {/* Radial dark vignette behind centered Hero text for crisp legibility */}
        <rect x="0" y="0" width="1440" height="760" fill="url(#hero-vignette)" />
      </svg>
    </div>
  );
}
