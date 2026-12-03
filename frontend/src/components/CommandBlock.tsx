import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CommandBlock({
  command,
  label,
}: {
  command: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div style={{ display: "grid", gap: "0.35rem" }}>
      {label && (
        <span className="mono" style={{ fontSize: "0.74rem", color: "var(--ink-secondary)" }}>
          {label}
        </span>
      )}
      <div className="command-box">
        <code>{command}</code>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={handleCopy}
          aria-label={`Copy command: ${command}`}
          style={{ flexShrink: 0 }}
        >
          {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
    </div>
  );
}
