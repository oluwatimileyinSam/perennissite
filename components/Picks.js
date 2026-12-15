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

// A pick as a match ticket: league and time, both teams with their form,
// the selection beside its price, and the chance along the foot.
export function PickCard({ pick }) {
  const chance = pick.probability * 100;
  return (
    <article className="pc">
      <header className="pc-top">
        <span className="pc-league">{pick.league}</span>
        <time className="pc-time num" dateTime={pick.kickoff_utc || undefined}>{kickoffTime(pick.kickoff_utc)}</time>
      </header>
      <div className="pc-teams">
        <TeamLine name={pick.home_team} form={pick.home_form} />
        <TeamLine name={pick.away_team} form={pick.away_form} />
        {pick.home_extra && pick.away_extra && (
          <p className="pc-extra num">
            Average score, last 5: <span className="nowrap">{pick.home_extra.replace(" avg", "")}</span> and{" "}
            <span className="nowrap">{pick.away_extra.replace(" avg", "")}</span>
          </p>
        )}
      </div>
      <div className="pc-pick">
        <div style={{ minWidth: 0 }}>
          <p className="pc-market">{pick.group}</p>
          <p className="pc-sel">{pick.selection}</p>
        </div>
        <div className="pc-price">
          <span className="pc-odds num">{odds(pick.odds)}</span>
          <span className="pc-book">{pick.bookmaker}</span>
        </div>
      </div>
      <footer className="pc-foot">
        <p className="pc-chance num"><b>{pct(pick.probability)}%</b> chance</p>
        <Meter chance={chance} />
        {pick.min_odds != null && <p className="pc-min num">Min {odds(pick.min_odds)}</p>}
      </footer>
    </article>
  );
}

function TeamLine({ name, form }) {
  return (
    <div className="pc-team">
      <span className="pc-name">{name}</span>
      <TeamForm value={form} label={name} hideLabel />
    </div>
  );
}

function Leg({ leg }) {
  return (
    <li className="leg">
      <div className="stack" style={{ gap: 6 }}>
        <p className="big" style={{ fontSize: "1.375rem" }}>{pct(leg.probability)}%</p>
        <Meter chance={leg.probability * 100} />
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{ fontWeight: 600 }}>{leg.selection}</p>
        <p className="small muted">{leg.group ? `${leg.group}. ` : ""}
          {leg.home_team} vs {leg.away_team}, {kickoffTime(leg.kickoff_utc)}
        </p>
      </div>
      <div style={{ textAlign: "right" }}>
        <p className="big" style={{ fontSize: "1.375rem" }}>{odds(leg.odds)}</p>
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
