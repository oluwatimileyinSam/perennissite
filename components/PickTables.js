import CopyButton from "@/components/CopyButton";
import { kickoffTime } from "@/lib/dates";
import { edge, odds, pct } from "@/lib/markets";
import { chanceTogether } from "@/lib/picks";

export function StatusTag({ status }) {
  if (status === "won") return <span className="tag status-won">Won</span>;
  if (status === "lost") return <span className="tag status-lost">Lost</span>;
  return <span className="tag status-pending">Pending</span>;
}

function score(row) {
  if (row.actual_home_goals == null || row.actual_away_goals == null) return null;
  return `${row.actual_home_goals}-${row.actual_away_goals}`;
}

export function PicksTable({ rows, showStatus = false, showDate = false }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {showDate && <th>Date</th>}
            <th>Time</th>
            <th>Match</th>
            <th>Pick</th>
            <th className="num">Chance</th>
            <th className="num">Odds</th>
            <th className="num hide-mobile">Min</th>
            {showStatus && <th>Result</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={`${row.board_type}-${row.id}`}
              className={showStatus && row.status === "won" ? "row-won" : showStatus && row.status === "lost" ? "row-lost" : ""}
            >
              {showDate && <td className="num" style={{ textAlign: "left" }}>{row.prediction_date?.slice(5)}</td>}
              <td className="num" style={{ textAlign: "left" }}>{kickoffTime(row.kickoff_utc)}</td>
              <td>
                <div className="match">{row.home_team} vs {row.away_team}</div>
                <span className="league">{row.league}</span>
              </td>
              <td>
                <div className="pick">{row.selection}</div>
                <span className="tag">{row.group}</span>
              </td>
              <td className="num">{pct(row.probability)}</td>
              <td className="num">
                {row.odds ? odds(row.odds) : "Check"}
                {row.bookmaker && row.odds ? <div className="league">{row.bookmaker}</div> : null}
              </td>
              <td className="num hide-mobile">{odds(row.min_odds)}</td>
              {showStatus && (
                <td>
                  <StatusTag status={row.status} />
                  {score(row) && <div className="league">FT {score(row)}</div>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ValuePicks({ rows, showStatus }) {
  return (
    <div className="grid grid-2">
      {rows.map((row) => (
        <div className="value-card" key={row.id}>
          <div className="small muted">{kickoffTime(row.kickoff_utc)} · {row.league}</div>
          <div className="match">{row.home_team} vs {row.away_team}</div>
          <div className="pick" style={{ fontSize: 18 }}>{row.selection}</div>
          <div className="value-stats">
            <span>Chance <b>{pct(row.probability)}</b></span>
            <span>Odds <b className="figure">{odds(row.odds)}</b></span>
            {row.expected_value != null && <span className="value-edge">Value {edge(row.expected_value)}</span>}
            {showStatus && <StatusTag status={row.status} />}
          </div>
        </div>
      ))}
    </div>
  );
}

export function BookingCodes({ codes, legs }) {
  if (!codes?.length) return null;
  return (
    <div className="codes">
      {codes.map((code) => (
        <div className="code-card" key={code.code}>
          <div className="code-head">
            <span>{code.legs === legs.length ? `All ${code.legs} legs` : `Top ${code.legs} legs`}</span>
            <span>Chance <b style={{ color: "var(--green)" }}>{pct(chanceTogether(legs, code.legs), 1)}</b></span>
          </div>
          <div className="code-value">{code.code}</div>
          <div className="code-actions">
            <CopyButton text={code.code} />
            <a className="btn btn-gold" href={code.url} target="_blank" rel="noopener noreferrer">Open in SportyBet</a>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Board({ board, showStatus }) {
  const { legs } = board;
  const ladder = [3, 5, 8].filter((n) => n < legs.length);
  return (
    <div className="card stack">
      <div>
        <h3>{board.title}</h3>
        <p className="small muted">
          Best chance first. Fewer legs means a better chance the whole slip lands.
        </p>
      </div>
      {legs.length ? (
        <>
          <PicksTable rows={legs} showStatus={showStatus} />
          <div className="grid grid-4">
            {ladder.map((n) => (
              <div className="kpi" key={n}>
                <div className="kpi-value">{pct(chanceTogether(legs, n), 1)}</div>
                <div className="kpi-label">Top {n} together</div>
              </div>
            ))}
            <div className="kpi">
              <div className="kpi-value">{pct(chanceTogether(legs, legs.length), 1)}</div>
              <div className="kpi-label">All {legs.length} together</div>
            </div>
          </div>
          <BookingCodes codes={board.codes} legs={legs} />
        </>
      ) : (
        <p className="muted">No options on this board for this day.</p>
      )}
    </div>
  );
}
