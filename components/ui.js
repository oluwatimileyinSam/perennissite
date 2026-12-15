// Small shared pieces: icons (one stroke family), the chance meter,
// team form and result chips.

export function Icon({ name, size = 16 }) {
  const paths = {
    check: <path d="M2 7.5l3 3 7-7" />,
    cross: <path d="M3 3l8 8M11 3l-8 8" />,
    copy: (
      <>
        <rect x="5" y="5" width="8" height="8" rx="1.5" />
        <path d="M10.5 3H3.5A1 1 0 0 0 2.5 4v7" />
      </>
    ),
    out: <path d="M8.5 2.5h3v3M11.5 2.5L6 8M10 8.5v3H2.5V4H5.5" />,
    info: (
      <>
        <circle cx="7" cy="7" r="5.5" />
        <path d="M7 6.2v3.6M7 4.2v.1" />
      </>
    ),
    chart: <path d="M2 11l3.5-4 3 2.5L12 4M2 2v10h10" />,
    filter: <path d="M2 2.5h10l-4 4.5v4l-2 1V7z" />,
    settle: (
      <>
        <circle cx="7" cy="7" r="5.5" />
        <path d="M4.5 7.2l1.8 1.8 3.4-3.8" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function Meter({ chance }) {
  const value = Number(chance) || 0;
  const on = Math.floor(value / 10);
  return (
    <span className="meter" role="img" aria-label={`${value.toFixed(0)}% chance`}>
      {Array.from({ length: 10 }, (_, i) => (
        <i key={i} className={i < on ? "on" : ""} />
      ))}
    </span>
  );
}

// "W W D L W (9-4)" -> coloured letters, newest first.
export function TeamForm({ value, label, hideLabel = false }) {
  if (!value) return null;
  const letters = (String(value).match(/\b[WDL]\b/g) || []).slice(0, 5);
  if (!letters.length) return null;
  return (
    <span>
      {label && !hideLabel && <span className="small muted">{label}</span>}
      <span className="form" aria-label={`${label || "Team"} last ${letters.length}: ${letters.join(" ")}, newest first`}>
        {letters.map((letter, index) => (
          <b key={index} className={letter}>{letter}</b>
        ))}
      </span>
    </span>
  );
}

export function ResultChip({ status }) {
  if (status === "won") return <span className="chip chip-won"><Icon name="check" size={14} />Won</span>;
  if (status === "lost") return <span className="chip chip-lost"><Icon name="cross" size={14} />Lost</span>;
  return <span className="chip chip-pending">Pending</span>;
}

export function Pct({ value, digits = 0, unitSize }) {
  const number = Number(value);
  if (!Number.isFinite(number)) return <>-</>;
  return (
    <>
      {(number * 100).toFixed(digits)}
      <span style={unitSize ? { fontSize: unitSize } : undefined}>%</span>
    </>
  );
}
