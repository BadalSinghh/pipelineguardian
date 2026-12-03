import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, Copy } from "lucide-react";

interface CodeBlockProps {
  code: string;
  filename?: string;
  highlightLine?: number | null;
  highlightTone?: "high" | "medium";
  label?: string;
  scanKey?: string;
}

export function CodeBlock({
  code,
  filename,
  highlightLine,
  highlightTone = "high",
  label,
  scanKey,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const prefersReduced = useReducedMotion();
  const lines = code.split(/\r?\n/);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="code-frame">
      {(filename || label) && (
        <div className="code-frame__header">
          <span>{filename ?? label}</span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={handleCopy}
            aria-label="Copy source code"
            style={{ padding: "0.22rem 0.55rem", fontSize: "0.72rem" }}
          >
            {copied ? (
              <>
                <Check size={12} aria-hidden="true" /> Copied
              </>
            ) : (
              <>
                <Copy size={12} aria-hidden="true" /> Copy
              </>
            )}
          </button>
        </div>
      )}
      <div className="code-lines" role="region" aria-label={filename ?? "Code snippet"}>
        {scanKey && !prefersReduced && (
          <motion.div
            key={scanKey}
            className="scan-beam"
            initial={{ top: "4%", opacity: 0 }}
            animate={{ top: "94%", opacity: [0, 0.85, 0.85, 0] }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
          />
        )}
        {lines.map((lineText, idx) => {
          const lineNum = idx + 1;
          const isHighlighted = highlightLine === lineNum;
          const highlightClass = isHighlighted
            ? highlightTone === "medium"
              ? "code-line--medium"
              : "code-line--highlighted"
            : "";

          return (
            <div key={lineNum} className={`code-line ${highlightClass}`}>
              <span className="code-line__num">{lineNum}</span>
              <span className="code-line__text">{lineText || " "}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
