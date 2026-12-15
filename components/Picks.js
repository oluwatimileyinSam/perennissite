import CopyButton from "@/components/CopyButton";
import { Icon, Meter, TeamForm } from "@/components/ui";
import { kickoffTime } from "@/lib/dates";
import { chanceTogether } from "@/lib/picks";

function pct(value, digits = 0) {
  return `${(Number(value) * 100).toFixed(digits)}`;
}

function odds(value) {
  const number = Number(value);
  return number > 0 ? number.toFixed(2) : "-";
}

export function PickCard({ pick }) {
  const chance = pick.probability * 100;
  return (
    <article className="card pick-card">
      <div className="pick-meta">
        <p className="small muted">{pick.league}, {kickoffTime(pick.kickoff_utc)}</p>
        <p className="small muted">{pick.group}</p>
      </div>
      <div>
        <h3 className="pick-match">{pick.home_team} vs {pick.away_team}</h3>
        <p className="pick-name">{pick.selection}</p>
      </div>
      <div className="pick-numbers">
        <div className="stack" style={{ gap: 8 }}>
          <p className="big" style={{ fontSize: "3rem" }}>
            {pct(pick.probability)}<span style={{ fontSize: "1.5rem" }}>%</span>
          </p>
          <Meter chance={chance} />
          <p className="small muted">chance of winning</p>
        </div>
        <div className="stub">
          <p className="big" style={{ fontSize: "2rem" }}>{odds(pick.odds)}</p>
          <p className="small muted">{pick.bookmaker}</p>
          {pick.min_odds != null && <p className="small muted num">Min {odds(pick.min_odds)}</p>}
        </div>
      </div>
      {(pick.home_form || pick.away_form) && (
        <div className="form-row">
          <TeamForm value={pick.home_form} label={pick.home_team} />
          <TeamForm value={pick.away_form} label={pick.away_team} />
        </div>
      )}
    </article>
  );
}

function Leg({ leg }) {
  return (
    <li className="leg">
      <div className="stack" style={{ gap: 4 }}>
        <p className="big" style={{ fontSize: "1.75rem" }}>{pct(leg.probability)}%</p>
        <Meter chance={leg.probability * 100} />
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{ fontWeight: 600 }}>{leg.selection}</p>
        <p className="small muted">
          {leg.home_team} vs {leg.away_team}, {kickoffTime(leg.kickoff_utc)}
        </p>
      </div>
      <div style={{ textAlign: "right" }}>
        <p className="num" style={{ fontWeight: 600 }}>{odds(leg.odds)}</p>
        <p className="small muted">{leg.bookmaker}</p>
      </div>
    </li>
  );
}

// A board as a betting slip: legs on the left, combined chance and the
// SportyBet codes on the stub. The first code's Open button is the page's
// one accent action.
export function Slip({ board, accentFirst = false }) {
  const legs = board.legs;
  const together = chanceTogether(legs);
  return (
    <section className="card slip" aria-labelledby={`slip-${board.key}`}>
      <div className="slip-legs">
        <h2 id={`slip-${board.key}`} style={{ fontSize: "2.25rem" }}>{board.title}</h2>
        <p className="small muted">{board.note}</p>
        <ul style={{ listStyle: "none", margin: "8px 0 0", padding: 0 }}>
          {legs.map((leg) => <Leg key={leg.key} leg={leg} />)}
        </ul>
      </div>
      <div className="slip-stub">
        <p className="small muted">All {legs.length} together</p>
        <p className="big" style={{ fontSize: "3.5rem" }}>{pct(together, 1)}%</p>
        <Meter chance={together * 100} />
        {board.codes.length > 0 ? (
          board.codes.map((code, index) => {
            const chance = chanceTogether(legs.slice(0, code.legs));
            return (
              <div className="code-block" key={code.code}>
                <p className="small muted">
                  {code.legs >= legs.length ? `All ${code.legs} legs` : `Top ${code.legs} legs`}, together {pct(chance, 1)}%
                </p>
                <p className="code-value">{code.code}</p>
                <div className="two-btns">
                  <CopyButton text={code.code} label="Copy" className="btn btn-line" />
                  <a
                    className={`btn ${accentFirst && index === 0 ? "btn-accent" : "btn-brand"}`}
                    href={code.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon name="out" />SportyBet
                  </a>
                </div>
              </div>
            );
          })
        ) : (
          <p className="small muted" style={{ paddingTop: 16 }}>
            {board.codeNote || "No booking code for this slip."}
          </p>
        )}
      </div>
    </section>
  );
}
