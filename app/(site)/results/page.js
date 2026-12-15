import AutoSelect from "@/components/AutoSelect";
import Calibration from "@/components/Calibration";
import { ResultChip, Meter } from "@/components/ui";
import { lagosToday, shortDate } from "@/lib/dates";
import { byBand, settledRecord, summarise } from "@/lib/record";
import { getSettings, resultsStart } from "@/lib/settings";

export const metadata = {
  title: "Results record",
  description: "Every settled Perennis Prediction pick since launch, won and lost.",
};
export const dynamic = "force-dynamic";

const PERIODS = { all: "Since launch", 30: "Last 30 days", 7: "Last 7 days" };
const SPORTS = { all: "All sports", football: "Football", basketball: "Basketball" };
const OUTCOMES = { all: "Won and lost", won: "Won", lost: "Lost" };
const PAGE = 100;

export default async function ResultsPage({ searchParams }) {
  const params = await searchParams;
  const period = PERIODS[params?.period] ? params.period : "all";
  const sport = SPORTS[params?.sport] ? params.sport : "all";
  const outcome = OUTCOMES[params?.outcome] ? params.outcome : "all";
  const start = resultsStart(await getSettings().catch(() => ({})));
  const today = lagosToday();
  const rows = await settledRecord(today, {
    startDate: start,
    days: period === "all" ? null : Number(period),
    sport,
  });
  const all = summarise(rows);
  const bands = byBand(rows);
  const listed = (outcome === "all" ? rows : rows.filter((row) => row.status === outcome)).slice(0, PAGE);

  return (
    <>
      <section className="dark">
        <div className="wrap split" style={{ paddingTop: 56, paddingBottom: 64, alignItems: "end" }}>
          <div className="stack">
            <h1>The record since launch</h1>
            <p className="muted measure">
              Every settled pick{start ? ` from ${shortDate(start)}` : ""}, won or lost, read straight from the
              database. Nothing is edited, hidden or rounded in our favour.
            </p>
          </div>
          <div className="panel-dark num" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
            <div style={{ gridColumn: "span 2" }}>
              <p className="big" style={{ fontSize: "4.5rem" }}>
                {all.winRate == null ? "-" : `${(all.winRate * 100).toFixed(1)}%`}
              </p>
              <p className="small muted">of {all.settled} settled picks won</p>
            </div>
            <div>
              <p className="big" style={{ fontSize: "2.5rem", color: "var(--success-on-brand)" }}>{all.won}</p>
              <p className="small muted">won</p>
            </div>
            <div>
              <p className="big" style={{ fontSize: "2.5rem", color: "var(--danger-on-brand)" }}>{all.lost}</p>
              <p className="small muted">lost</p>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap page-top stack-l">
        <form className="filters" method="get" action="/results" aria-label="Filter the record">
          <label className="field">Sport
            <AutoSelect name="sport" defaultValue={sport}>
              {Object.entries(SPORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </AutoSelect>
          </label>
          <label className="field">Period
            <AutoSelect name="period" defaultValue={period}>
              {Object.entries(PERIODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </AutoSelect>
          </label>
          <label className="field">Result
            <AutoSelect name="outcome" defaultValue={outcome}>
              {Object.entries(OUTCOMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </AutoSelect>
          </label>
          <noscript><button className="btn btn-brand btn-small" type="submit">Apply</button></noscript>
        </form>

        <section className="split" aria-label="By chance band">
          <div className="card-l stack">
            <h2 style={{ fontSize: "2.25rem" }}>Chance we gave, against how often they won</h2>
            {all.settled ? <Calibration bands={bands} /> : <p className="muted">This fills in as picks are settled.</p>}
          </div>
          <div className="stack">
            <h2 style={{ fontSize: "2rem" }}>By chance band</h2>
            <div className="table-wrap">
              <table className="t">
                <thead>
                  <tr>
                    <th scope="col" style={{ width: "32%" }}>Band</th>
                    <th scope="col" className="r" style={{ width: "17%" }}>Settled</th>
                    <th scope="col" className="r" style={{ width: "17%" }}>Won</th>
                    <th scope="col" className="r" style={{ width: "17%" }}>Lost</th>
                    <th scope="col" className="r" style={{ width: "17%" }}>Win rate</th>
                  </tr>
                </thead>
                <tbody>
                  {bands.map((band) => (
                    <tr key={band.label}>
                      <th scope="row">{band.label}</th>
                      <td className="r">{band.settled}</td>
                      <td className="r">{band.won}</td>
                      <td className="r">{band.lost}</td>
                      <td className="r" style={{ fontWeight: 600 }}>
                        {band.winRate == null ? "-" : `${(band.winRate * 100).toFixed(1)}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="stack" aria-labelledby="every">
          <h2 id="every">Every settled pick</h2>
          {listed.length ? (
            <div className="table-wrap">
              <table className="t" style={{ minWidth: 920 }}>
                <thead>
                  <tr>
                    <th scope="col" style={{ width: "9%" }}>Date</th>
                    <th scope="col" style={{ width: "10%" }}>Sport</th>
                    <th scope="col" style={{ width: "25%" }}>Fixture</th>
                    <th scope="col" style={{ width: "22%" }}>Market</th>
                    <th scope="col" className="r" style={{ width: "13%" }}>Odds</th>
                    <th scope="col" className="r" style={{ width: "10%" }}>Chance</th>
                    <th scope="col" style={{ width: "11%" }}>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {listed.map((row) => (
                    <tr key={row.key}>
                      <td className="nowrap">{shortDate(row.prediction_date)}</td>
                      <td>{row.sport === "football" ? "Football" : "Basketball"}</td>
                      <td>
                        <p style={{ fontWeight: 600 }}>{row.home_team} vs {row.away_team}</p>
                        <p className="small muted">{row.league}</p>
                      </td>
                      <td>{row.selection}</td>
                      <td className="r">
                        {row.odds ? <><strong>{Number(row.odds).toFixed(2)}</strong> <span className="small muted">{row.bookmaker}</span></> : "-"}
                      </td>
                      <td className="r">
                        <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-end" }}>
                          <span>{Math.round(row.probability * 100)}%</span>
                          <span style={{ width: 80 }}><Meter chance={row.probability * 100} /></span>
                        </div>
                      </td>
                      <td><ResultChip status={row.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">
              <p className="muted">
                {start && start >= today
                  ? `The record starts on ${shortDate(start)}. Results go up the morning after each match day.`
                  : "No settled picks match these filters yet."}
              </p>
            </div>
          )}
          {rows.length > PAGE && outcome === "all" && (
            <p className="small muted">Showing the latest {PAGE} of {rows.length}. Every pick is counted in the figures above.</p>
          )}
          <p className="small muted">
            Odds are as they were when each pick was posted, with the bookmaker named. Past results do not guarantee
            future results.
          </p>
        </section>
      </div>
    </>
  );
}
