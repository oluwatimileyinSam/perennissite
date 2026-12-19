import Link from "next/link";
import AutoSelect from "@/components/AutoSelect";
import CodeBooker from "@/components/CodeBooker";
import { PickTable, SlipTable } from "@/components/Picks";
import { Icon } from "@/components/ui";
import { requireActive } from "@/lib/auth";
import { kickoffTime, lagosToday, prettyDate, shiftDate } from "@/lib/dates";
import { MARKET_GROUPS } from "@/lib/markets";
import { footballDay } from "@/lib/picks";
import { basketballDay } from "@/lib/basketball";
import { sportsFor } from "@/lib/plans";

export const metadata = { title: "Picks" };
export const dynamic = "force-dynamic";

const DAYS = [
  { key: "today", label: "Today", shift: 0 },
  { key: "tomorrow", label: "Tomorrow", shift: 1 },
];
const SORTS = { time: "Kickoff time", chance: "Highest chance", odds: "Highest odds" };

function href(params) {
  return `/picks?${new URLSearchParams(params).toString()}`;
}

export default async function PicksPage({ searchParams }) {
  const params = await searchParams;
  const member = await requireActive("/picks");
  const allowed = sportsFor(member);
  const sport = params?.sport === "basketball" ? "basketball" : params?.sport === "football" ? "football" : allowed[0];
  const day = DAYS.find((d) => d.key === params?.day) || DAYS[0];
  const sort = SORTS[params?.sort] ? params.sort : "time";
  const market = MARKET_GROUPS.includes(params?.market) ? params.market : "";
  const date = shiftDate(lagosToday(), day.shift);
  const keep = { sport, day: day.key, sort, ...(market ? { market } : {}) };
  const hasSport = allowed.includes(sport);

  const data = hasSport
    ? sport === "basketball" ? await basketballDay(date) : await footballDay(date)
    : { daily: [], boards: [] };
  let daily = market && sport === "football" ? data.daily.filter((row) => row.group === market) : data.daily;
  if (sort === "chance") daily = [...daily].sort((a, b) => b.probability - a.probability);
  if (sort === "odds") daily = [...daily].sort((a, b) => (b.odds || 0) - (a.odds || 0));
  const boards = data.boards.filter((board) => board.legs.length >= 2);
  const codeBoards = [...boards, ...(data.dailyBoard?.legs.length >= 2 ? [data.dailyBoard] : [])];
  const missingCodes = codeBoards.some((board) => Math.max(0, ...board.codes.map((c) => c.legs)) < board.legs.length);
  const avg = data.daily.length ? data.daily.reduce((s, r) => s + r.probability, 0) / data.daily.length : null;
  const first = data.daily[0]?.kickoff_utc;
  const early = day.shift > 0;
  if (early) boards.forEach((board) => { board.codeNote = "Codes are booked on the final list at 07:45."; });

  const sportName = sport === "basketball" ? "basketball" : "football";
  const timeWord = sport === "basketball" ? "tip-off" : "kickoff";

  return (
    <div className="wrap page-top stack-l report">
      <header className="stack" style={{ gap: 20 }}>
        <div className="row-between">
          <div>
            <h1>Daily {sportName} picks</h1>
            <p className="muted" style={{ paddingTop: 6 }}>
              {prettyDate(date)}. Times are Lagos time (WAT).{" "}
              {early ? "Early list. The final list posts at 07:45." : "Posted at 07:45."}
            </p>
          </div>
          <div className="tab-pair">
            <nav aria-label="Sport" className="segmented">
              {["football", "basketball"].map((s) => (
                <Link key={s} href={href({ ...keep, sport: s, market: "" })} aria-current={s === sport ? "page" : undefined}>
                  {s === "football" ? "Football" : "Basketball"}
                </Link>
              ))}
            </nav>
            <nav aria-label="Day" className="segmented">
              {DAYS.map((d) => (
                <Link key={d.key} href={href({ ...keep, day: d.key })} aria-current={d.key === day.key ? "page" : undefined}>
                  {d.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
        <dl className="kpi num">
          <Figure value={data.daily.length} label="Picks" />
          <Figure value={avg == null ? "-" : `${(avg * 100).toFixed(1)}%`} label="Average chance" />
          <Figure value={first ? kickoffTime(first) : "-"} label={`First ${timeWord}`} />
          <Figure value={boards.length} label="Slips" />
        </dl>
      </header>

      {!hasSport ? (
        <div className="empty stack">
          <h2>{sport === "football" ? "Football" : "Basketball"} isn&apos;t in your plan</h2>
          <p className="muted">Your plan covers {allowed.join(" and ")}. Switch to Both on the Plans page to see every pick.</p>
          <Link className="btn btn-brand" href="/plans" style={{ alignSelf: "flex-start" }}>See plans</Link>
        </div>
      ) : (
        <>
          {early && (
            <p className="notice-early">
              <Icon name="info" size={20} />
              <span>
                Early picks for tomorrow. At 07:45 each one is checked again with fresh odds, injuries and lineups.
                Some may change or go, so take the final list before you bet.
              </span>
            </p>
          )}

          <section className="stack" aria-labelledby="daily">
            <div className="row-between">
              <div>
                <h2 id="daily">All picks by {timeWord}</h2>
                <p className="small muted measure">
                  One pick per match, 70% chance or better, odds of 1.20 and up. Odds are as posted, with the
                  bookmaker named. Min is the lowest price worth taking: below it, skip the pick.
                </p>
              </div>
              {sport === "football" && (
                <form className="filters" method="get" action="/picks">
                  <input type="hidden" name="sport" value={sport} />
                  <input type="hidden" name="day" value={day.key} />
                  <label className="field">Sort by
                    <AutoSelect name="sort" defaultValue={sort}>
                      {Object.entries(SORTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                    </AutoSelect>
                  </label>
                  <label className="field">Market
                    <AutoSelect name="market" defaultValue={market}>
                      <option value="">All markets</option>
                      {MARKET_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
                    </AutoSelect>
                  </label>
                  <noscript><button className="btn btn-brand btn-small" type="submit">Apply</button></noscript>
                </form>
              )}
            </div>
            {!early && missingCodes && (
              <CodeBooker sport={sport} quiet={codeBoards.every((board) => board.codes.length > 0)} />
            )}
            {daily.length ? (
              <PickTable picks={daily} board={market || sort !== "time" ? null : data.dailyBoard} />
            ) : (
              <div className="empty">
                <p className="muted">
                  {market
                    ? "No picks in this market. Choose All markets to see the rest."
                    : sport === "basketball" && !data.daily.length
                      ? "No basketball picks for this day yet. Picks go up every morning at about 07:45."
                      : early
                        ? "Tomorrow's early picks go up after this morning's run. Check back later today."
                        : "No picks met the rules for this day. Picks go up every morning at about 07:45."}
                </p>
              </div>
            )}
          </section>

          {sport === "football" && !market && data.bestValue?.length > 0 && (
            <section className="stack" aria-labelledby="best-value">
              <div>
                <h2 id="best-value">Best value bets</h2>
                <p className="small muted measure">
                  The picks above where our chance beats the price by the most. These make money over time.
                  A high chance alone does not.
                </p>
              </div>
              <PickTable picks={data.bestValue} board={null} />
            </section>
          )}

          {sport === "football" && !market && data.valuePicks?.length > 0 && (
            <section className="stack" aria-labelledby="value-picks">
              <div>
                <h2 id="value-picks">Value picks (bigger odds)</h2>
                <p className="small muted measure">
                  Picks under 70% where the price is well above our chance, from odds of 1.40 up, best value first.
                  They lose more often than the picks above, so stake less on them. Each win pays more. Play them as singles.
                </p>
              </div>
              <PickTable picks={data.valuePicks} board={null} />
            </section>
          )}

          {boards.length > 0 && (
            <section className="stack" aria-labelledby="slips">
              <div>
                <h2 id="slips">Build your slip</h2>
                <p className="small muted measure">
                  Each slip shows the chance that all its legs win together. Every leg you add lowers it. Codes come from
                  SportyBet, or football.com when SportyBet can&apos;t make one. Where they don&apos;t have our exact line, the code uses their
                  nearest line that is the same bet or easier, never harder. Their prices can differ from ours, and a leg they don&apos;t offer is left out of the code.
                </p>
              </div>

              {boards.map((board, i) => <SlipTable key={board.key} board={board} accentFirst={i === 0} />)}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Figure({ value, label }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
