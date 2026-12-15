// Predicted chance against how often picks actually won, per chance band.
// Bands with no settled picks show an outline only and no figure.
export default function Calibration({ bands }) {
  const height = 220;
  const width = 600;
  const slot = width / bands.length;
  const ordered = [...bands].reverse(); // 70 to 74 first
  return (
    <figure style={{ margin: 0 }} className="stack">
      <div className="small" style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 14, height: 14, border: "2px solid var(--line-strong)", display: "inline-block" }} />
          Chance we gave (band average)
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 14, height: 14, background: "var(--brand)", display: "inline-block" }} />
          How often they won
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height + 36}`}
        width="100%"
        role="img"
        aria-label="Chance we gave against how often picks won, for each chance band"
        style={{ display: "block", height: "auto" }}
      >
        {ordered.map((band, i) => {
          const x = i * slot + slot * 0.18;
          const w = slot * 0.3;
          const predicted = band.avgChance ?? (band.min + Math.min(band.max, 1)) / 2;
          const ph = height * predicted;
          const ah = band.winRate == null ? 0 : height * band.winRate;
          return (
            <g key={band.label}>
              <rect x={x} y={height - ph} width={w} height={ph} fill="none" stroke="#7C8899" strokeWidth="2" />
              {band.winRate != null && <rect x={x + w + 4} y={height - ah} width={w} height={ah} fill="#0E1B2E" />}
              {band.winRate != null && (
                <text x={x + w * 1.5 + 4} y={height - ah - 8} textAnchor="middle" fontSize="14" fontWeight="600" fill="#0E1B2E">
                  {Math.round(band.winRate * 100)}%
                </text>
              )}
              <text x={x + w + 2} y={height + 24} textAnchor="middle" fontSize="14" fill="#4A5568">
                {band.label.replace(" and up", "+").replace("%", "")}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="small muted">
        When the dark bar is level with the outline, the chance we gave was right for that band.
      </figcaption>
    </figure>
  );
}
