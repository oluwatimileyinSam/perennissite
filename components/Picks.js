import CopyButton from "@/components/CopyButton";
import { Icon, Meter, Ring, TeamForm } from "@/components/ui";
import { kickoffTime } from "@/lib/dates";
import { chanceTogether } from "@/lib/picks";

function pct(value, digits = 0) {
  return `${(Number(value) * 100).toFixed(digits)}`;
}

function odds(value) {
  const number = Number(value);
  return number > 0 ? number.toFixed(2) : "-";
}

// A pick: the chance ring on the left; league, teams with form, and the
// selection with its price on the right.
export function PickCard({ pick }) {
  return (
    <article className="pc">
      <div>
        <Ring chance={pick.probability * 100} />
        {pick.min_odds != null && <p className="pc-min num">Min {odds(pick.min_odds)}</p>}
      </div>
      <div style={{ minWidth: 0 }}>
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
      </div>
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
        <p className="big" style={{ fontSize: "1.5rem" }}>{pct(leg.probability)}%</p>
        <Meter chance={leg.probability * 100} />
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{ fontWeight: 600 }}>{leg.selection}</p>
        <p className="small muted">{leg.group ? `${leg.group}. ` : ""}
          {leg.home_team} vs {leg.away_team}, {kickoffTime(leg.kickoff_utc)}
        </p>
      </div>
      <div style={{ textAlign: "right" }}>
        <p className="big" style={{ fontSize: "1.5rem" }}>{odds(leg.odds)}</p>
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
        <h2 id={`slip-${board.key}`}>{board.title}</h2>
        <p className="small muted">{board.note}</p>
        <ul style={{ listStyle: "none", margin: "8px 0 0", padding: 0 }}>
          {legs.map((leg) => <Leg key={leg.key} leg={leg} />)}
        </ul>
      </div>
      <div className="slip-stub">
        <p className="small muted">All {legs.length} together</p>
        <p className="big" style={{ fontSize: "2.25rem" }}>{pct(together, 1)}%</p>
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
                    className={`btn ${accentFirst && index === 0 ? "btn-accent" : "btn-line"}`}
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

// Picks as the PDF lays them out: a shaded row per match (time, teams,
// league, form), then the pick row (selection, chance, odds, min).
export function PickTable({ picks, board }) {
  return (
    <div className="rt-wrap">
      <table className="rt num">
        <thead>
          <tr>
            <th scope="col" style={{ width: 72 }}>Time</th>
            <th scope="col">Match and pick</th>
            <th scope="col" style={{ width: 150 }}>Chance</th>
            <th scope="col" className="r" style={{ width: 110 }}>Odds</th>
            <th scope="col" className="r" style={{ width: 70 }}>Min</th>
          </tr>
        </thead>
        {picks.map((pick) => (
          <tbody key={pick.key}>
            <tr className="rt-match">
              <td className="rt-time">{kickoffTime(pick.kickoff_utc)}</td>
              <td colSpan={4}>
                <span className="rt-teams">
                  <span className="rt-team">{pick.home_team} <TeamForm value={pick.home_form} label={pick.home_team} hideLabel /></span>
                  <span className="rt-vs">vs</span>
                  <span className="rt-team">{pick.away_team} <TeamForm value={pick.away_form} label={pick.away_team} hideLabel /></span>
                </span>
                <span className="rt-league">{pick.league}</span>
              </td>
            </tr>
            <tr className="rt-pick">
              <td className="rt-gap" aria-hidden="true" />
              <td>
                <span className="rt-sel">{pick.selection}</span>
                <span className="rt-market">{pick.group}</span>
              </td>
              <td>
                <span className="rt-chance">
                  <b>{pct(pick.probability)}%</b>
                  <Meter chance={pick.probability * 100} />
                </span>
              </td>
              <td className="r">
                <b className="rt-odds">{odds(pick.odds)}</b>
                <span className="rt-book">{pick.bookmaker}</span>
              </td>
              <td className="r rt-min"><span className="rt-label">Min </span>{pick.min_odds != null ? odds(pick.min_odds) : "-"}</td>
            </tr>
          </tbody>
        ))}
      </table>
      {board && board.legs.length >= 2 && (
        <CodeFooter codes={board.codes} count={board.legs.length} note="No booking code for the list yet." />
      )}
      {picks.some((p) => p.home_form || p.away_form) && (
        <p className="small muted" style={{ padding: "10px 16px 12px", borderTop: "1px solid var(--line)" }}>Dots show each team&apos;s last five results, newest first: green won, red lost.</p>
      )}
    </div>
  );
}

// Chance that the best k options all win, for the ladder under a slip.
function ladder(legs) {
  const steps = [3, 5, 8].filter((k) => k < legs.length).map((k) => ({ label: `Top ${k}`, legs: k }));
  steps.push({ label: `All ${legs.length}`, legs: legs.length });
  return steps.map((step) => ({ ...step, chance: chanceTogether(legs.slice(0, step.legs)) }));
}

// A slip as the PDF shows it: "pick your own" options, best chance first,
// each with both teams' form, then the chance ladder and the booking codes.
export function SlipTable({ board, accentFirst = false }) {
  const legs = [...board.legs].sort((a, b) => b.probability - a.probability);
  const steps = ladder(legs);
  return (
    <section className="slip-t" aria-labelledby={`slip-${board.key}`}>
      <header className="slip-head">
        <div>
          <h3 id={`slip-${board.key}`}>{board.title}: pick your own</h3>
          <p className="small muted measure">
            {/best chance first/i.test(board.note || "") ? "" : `${board.note} `}
            {legs.length} options, one per match, best chance first. Pick the ones you like.
            Fewer legs means a better chance the slip lands. Only add a leg if the bookmaker pays at least Min.
          </p>
        </div>
      </header>
      <table className="rt rt-legs num">
        <thead>
          <tr>
            <th scope="col" style={{ width: 40 }}>#</th>
            <th scope="col" style={{ width: 64 }}>Time</th>
            <th scope="col">Match, form and pick</th>
            <th scope="col" style={{ width: 150 }}>Chance</th>
            <th scope="col" className="r" style={{ width: 90 }}>Odds</th>
            <th scope="col" className="r" style={{ width: 64 }}>Min</th>
          </tr>
        </thead>
        <tbody>
          {legs.map((leg, i) => (
            <tr key={leg.key}>
              <td className="rt-num">{i + 1}</td>
              <td className="rt-time">{kickoffTime(leg.kickoff_utc)}</td>
              <td>
                <span className="rt-sel">{leg.selection}</span>
                <span className="rt-market">{leg.group}</span>
                <span className="rt-leg-teams">
                  <span className="rt-team">{leg.home_team} <TeamForm value={leg.home_form} label={leg.home_team} hideLabel /></span>
                  <span className="rt-vs">vs</span>
                  <span className="rt-team">{leg.away_team} <TeamForm value={leg.away_form} label={leg.away_team} hideLabel /></span>
                </span>
              </td>
              <td>
                <span className="rt-chance"><b>{pct(leg.probability)}%</b><Meter chance={leg.probability * 100} /></span>
              </td>
              <td className="r">
                <b className="rt-odds">{odds(leg.odds)}</b>
                <span className="rt-book">{leg.bookmaker}</span>
              </td>
              <td className="r rt-min"><span className="rt-label">Min </span>{leg.min_odds != null ? odds(leg.min_odds) : "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="ladder num">
        {steps.map((step) => (
          <div key={step.label}>
            <dd>{pct(step.chance, 1)}%</dd>
            <dt>{step.label} together</dt>
          </div>
        ))}
      </dl>
      <CodeFooter codes={board.codes} count={legs.length} accent={accentFirst} note={board.codeNote} />
    </section>
  );
}

// The booking code for a slip or the picks list: the code holding the most legs.
export function CodeFooter({ codes = [], count, accent = false, note }) {
  const code = codes.reduce((best, c) => (!best || c.legs > best.legs ? c : best), null);
  const bookmaker = code?.bookmaker || "SportyBet";
  return (
    <footer className="slip-codes">
      {code ? (
        <div className="code-row">
          <span className="small muted">
            {bookmaker} code
            {code.legs < count ? ` (${code.legs} of the ${count}: ${bookmaker} doesn't offer the rest)` : ""}
          </span>
          <b className="code-value">{code.code}</b>
          <span className="code-btns">
            <CopyButton text={code.code} label="Copy" className="btn btn-line btn-small" />
            <a className={`btn btn-small ${accent ? "btn-accent" : "btn-line"}`} href={code.url} target="_blank" rel="noopener noreferrer">
              <Icon name="out" />{bookmaker}
            </a>
          </span>
        </div>
      ) : (
        <p className="small muted">{note || "No booking code yet."}</p>
      )}
    </footer>
  );
}
