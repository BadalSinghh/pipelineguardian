import { useState } from "react";
import { motion } from "motion/react";
import { ArrowDown, ArrowRight } from "lucide-react";
import {
  PRODUCTION_ARCH_NODES,
  RESEARCH_ARCH_NODES,
  type ArchNodeSpec,
} from "../data/siteContent";

function kindBadgeClass(kind: ArchNodeSpec["kind"]): string {
  if (kind === "deterministic") return "badge--deterministic";
  if (kind === "llm") return "badge--inferred";
  if (kind === "signal" || kind === "router") return "badge--medium";
  return "badge--neutral";
}

export function ArchitectureDiagram({ mode }: { mode: "production" | "research" }) {
  const nodes = mode === "production" ? PRODUCTION_ARCH_NODES : RESEARCH_ARCH_NODES;
  const [selectedId, setSelectedId] = useState(nodes[0].id);
  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];

  return (
    <div className="stack" style={{ gap: "1.25rem" }}>
      {mode === "production" ? (
        <div
          className="panel--inset section--grid-bg"
          style={{ padding: "1.6rem", display: "grid", gap: "1rem" }}
          aria-label="Production architecture diagram"
        >
          <div style={{ maxWidth: "28rem", marginInline: "auto", width: "100%" }}>
            <ArchNodeButton node={nodes[0]} active={selectedId === nodes[0].id} onSelect={setSelectedId} />
          </div>

          <AnimatedConnector />

          <div className="grid-3">
            {[nodes[1], nodes[2], nodes[3]].map((node) => (
              <ArchNodeButton
                key={node.id}
                node={node}
                active={selectedId === node.id}
                onSelect={setSelectedId}
              />
            ))}
          </div>

          <AnimatedConnector />

          <div className="grid-3">
            {[nodes[4], nodes[5], nodes[6]].map((node) => (
              <ArchNodeButton
                key={node.id}
                node={node}
                active={selectedId === node.id}
                onSelect={setSelectedId}
              />
            ))}
          </div>
        </div>
      ) : (
        <div
          className="panel--inset section--grid-bg"
          style={{ padding: "1.6rem", display: "grid", gap: "1.1rem" }}
          aria-label="Four-architecture research harness diagram"
        >
          <div className="mono" style={{ fontSize: "0.76rem", color: "var(--ink-secondary)", textAlign: "center" }}>
            pipelineguardian/conditions.py → run_audit(source_path, AuditCondition)
          </div>
          <div className="grid-4">
            {nodes.map((node) => (
              <ArchNodeButton
                key={node.id}
                node={node}
                active={selectedId === node.id}
                onSelect={setSelectedId}
              />
            ))}
          </div>
        </div>
      )}

      {/* Selected Node Inspector */}
      <div className="panel" style={{ display: "grid", gap: "0.8rem" }} aria-live="polite">
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.55rem" }}>
            <span className={`badge ${kindBadgeClass(selectedNode.kind)}`}>{selectedNode.kind}</span>
            <h3 style={{ fontSize: "1.05rem", fontWeight: 600 }}>{selectedNode.title}</h3>
          </div>
          <code style={{ fontSize: "0.76rem", color: "var(--accent)" }}>
            {selectedNode.file}
          </code>
        </div>

        <p style={{ color: "var(--ink-secondary)", fontSize: "0.9rem", lineHeight: 1.55 }}>
          {selectedNode.summary}
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.75rem 1.5rem",
            paddingTop: "0.7rem",
            borderTop: "1px solid var(--border-subtle)",
            fontSize: "0.79rem",
          }}
          className="mono"
        >
          <span>
            <span style={{ color: "var(--ink-muted)" }}>input: </span>
            {selectedNode.input}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <ArrowRight size={13} style={{ color: "var(--accent)" }} aria-hidden="true" />
            <span style={{ color: "var(--ink-muted)" }}>output: </span>
            {selectedNode.output}
          </span>
        </div>
      </div>
    </div>
  );
}

function AnimatedConnector() {
  return (
    <motion.div
      initial={{ opacity: 0.25, scaleY: 0.6 }}
      whileInView={{ opacity: 1, scaleY: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      style={{ display: "flex", justifyContent: "center", color: "var(--ink-muted)" }}
      aria-hidden="true"
    >
      <ArrowDown size={16} />
    </motion.div>
  );
}

function ArchNodeButton({
  node,
  active,
  onSelect,
}: {
  node: ArchNodeSpec;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      className={`arch-node ${active ? "arch-node--active" : ""}`}
      onClick={() => onSelect(node.id)}
      onMouseEnter={() => onSelect(node.id)}
      aria-pressed={active}
    >
      <div>
        <span className={`badge ${kindBadgeClass(node.kind)}`}>{node.kind}</span>
      </div>
      <div style={{ fontWeight: 600, fontSize: "0.92rem", color: "var(--ink-primary)" }}>
        {node.title}
      </div>
      <div
        className="mono"
        style={{
          fontSize: "0.71rem",
          color: "var(--ink-muted)",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {node.file.replace("pipelineguardian/", "")}
      </div>
    </button>
  );
}
