import Link from "next/link";
import { lagosToday, shortDate } from "@/lib/dates";
import { pct } from "@/lib/markets";
import { settledResults, summarise } from "@/lib/picks";
import { PicksTable } from "@/components/PickTables";

export const metadata = {
  title: "Results record",
  description: "Every settled Perennis Prediction pick, won and lost.",
};
export const dynamic = "force-dynamic";

const RANGES = { 7: "7 days", 30: "30 days", 90: "90 days" };

export default async function ResultsPage({ searchParams }) {
  const params = await searchParams;
  const range = RANGES[params?.days] ? Number(params.days) : 30;
  const rows = await settledResults(lagosToday(), range);
  const all = summarise(rows);
  const daily = summarise(rows.filter((row) => row.board_type === "daily_picks"));
  const value = summarise(rows.filter((row) => row.board_type === "value_picks"));

  const byDate = new Map();
  for (const row of rows) {
    if (!byDate.has(row.prediction_date)) byDate.set(row.prediction_date, []);
    byDate.get(row.prediction_date).push(row);
  }

  return (
    <div className="wrap section stack">
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "end" }}>
        <div>
          <div className="eyebrow">Public record</div>
          <h1 style={{ marginBottom: 4 }}>Every pick, won and lost</h1>
          <p className="muted">Nothing is hidden. Each pick is settled from the final score.</p>
        </div>
        <div className="tabs">
          {Object.entries(RANGES).map(([days, label]) => (
            <Link key={days} href={`/results?days=${days}`} className={`tab ${Number(days) === range ? "active" : ""}`}>{label}</Link>
          ))}
        </div>
      </div>

      <div className="grid grid-4">
        <Kpi value={all.settled} label="Picks settled" />
        <Kpi value={pct(daily.winRate)} label={`Daily picks hit rate (${daily.won}/${daily.settled})`} />
        <Kpi value={pct(value.winRate)} label={`Value picks hit rate (${value.won}/${value.settled})`} />
        <Kpi
          value={all.roi == null ? "-" : `${all.roi >= 0 ? "+" : ""}${pct(all.roi, 1)}`}
          label={`Return per unit staked (${all.priced} priced picks)`}
        />
      </div>

      {rows.length ? (
        [...byDate.entries()].map(([date, dayRows]) => {
          const day = summarise(dayRows);
          return (
            <section key={date} className="stack" style={{ gap: 10 }}>
              <h3 style={{ marginBottom: 0 }}>
                {shortDate(date)} <span className="small muted">· {day.won} won, {day.lost} lost</span>
              </h3>
              <PicksTable rows={dayRows} showStatus />
            </section>
          );
        })
      ) : (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>The record starts with the first settled day. Check back tomorrow.</p>
        </div>
      )}
      <p className="small muted">
        Return per unit assumes 1 unit on every priced pick at the odds shown when it was posted.
        Past results do not promise future results.
      </p>
    </div>
  );
}

function Kpi({ value, label }) {
  return (
    <div className="kpi">
      <div className="kpi-value">{value}</div>
      <div className="kpi-label">{label}</div>
    </div>
  );
}
