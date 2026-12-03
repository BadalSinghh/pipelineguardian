interface MetricCardProps {
  label: string;
  value: string;
  note?: string;
  accent?: boolean;
}

export function MetricCard({ label, value, note, accent }: MetricCardProps) {
  return (
    <div className="metric-card">
      <span className="metric-card__label">{label}</span>
      <span
        className="metric-card__value"
        style={{
          ...(accent ? { color: "var(--accent)" } : {}),
          ...(value.length > 12 ? { fontSize: "clamp(1.05rem, 0.95rem + 0.45vi, 1.3rem)" } : {}),
        }}
      >
        {value}
      </span>
      {note && <span className="metric-card__note">{note}</span>}
    </div>
  );
}
