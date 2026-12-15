import Link from "next/link";
import AutoSelect from "@/components/AutoSelect";
import { PickCard, Slip } from "@/components/Picks";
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
  const avg = data.daily.length ? data.daily.reduce((s, r) => s + r.probability, 0) / data.daily.length : null;
  const first = data.daily[0]?.kickoff_utc;
  const early = day.shift > 0;
  if (early) boards.forEach((board) => { board.codeNote = "Codes are booked on the final list at 07:45."; });

  return (
    <>
      <section className="dark">
        <div className="wrap stack" style={{ paddingTop: 32, paddingBottom: 32, gap: 24 }}>
          <div className="row-between">
            <div>
              <p className="muted">{early ? "Early picks. Final list at 07:45, Lagos time" : "Posted 07:45, Lagos time"}</p>
              <h1 style={{ fontSize: "clamp(2.25rem, 4.5vw, 3.25rem)", paddingTop: 4 }}>{prettyDate(date)}</h1>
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
          <div className="num" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 24, borderTop: "1px solid var(--brand-line)", paddingTop: 24 }}>
            <Figure value={data.daily.length} label={`${sport} picks`} />
            <Figure value={avg == null ? "-" : `${(avg * 100).toFixed(1)}%`} label="average chance" />
            <Figure value={first ? kickoffTime(first) : "-"} label={sport === "basketball" ? "first tip-off" : "first kickoff"} />
            <Figure value={boards.length} label="slips" />
          </div>
        </div>
      </section>

      <div className="wrap page-top stack-l">
        {!hasSport ? (
          <div className="empty stack">
            <h2 style={{ fontSize: "2rem" }}>{sport === "football" ? "Football" : "Basketball"} isn&apos;t in your plan</h2>
            <p className="muted">Your plan covers {allowed.join(" and ")}. Switch to Both on the Plans page to see every pick.</p>
            <Link className="btn btn-brand" href="/plans" style={{ alignSelf: "flex-start" }}>See plans</Link>
          </div>
        ) : (
          <>
            {early && (
              <p className="notice-early">
                <Icon name="info" size={20} />
                <span>
                  These are early picks for tomorrow. At 07:45 tomorrow the bot checks each one again with fresh odds,
                  injuries and lineups. Some may change or be removed, so take the final list before you bet.
                </span>
              </p>
            )}
            <section className="stack" aria-labelledby="daily">
              <div className="row-between">
                <div>
                  <h2 id="daily">{early ? "Tomorrow's picks" : "Today's picks"}</h2>
                  <p className="muted">One per match. 70% chance or better, real odds of 1.20 and up, as posted.</p>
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
              {daily.length ? (
                <div className="grid-cards">{daily.map((pick) => <PickCard key={pick.key} pick={pick} />)}</div>
              ) : (
                <div className="empty">
                  <p className="muted">
                    {market
                      ? "No picks in this market. Choose All markets to see the rest."
                      : sport === "basketball" && !data.daily.length
                        ? "Basketball is coming soon. Picks show here as soon as the basketball model posts them."
                        : early
                          ? "Tomorrow's early picks go up after this morning's run. Check back later today."
                          : "No picks met the rules for this day. Picks go up every morning at about 07:45."}
                  </p>
                </div>
              )}
            </section>

            {boards.length > 0 && (
              <section className="stack" aria-label="Slips">
                <h2>Slips</h2>
                {boards.map((board, i) => <Slip key={board.key} board={board} accentFirst={i === 0} />)}
                <p className="small muted">
                  SportyBet odds can differ from ours. A leg SportyBet doesn&apos;t offer is left out of its code.
                </p>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}

function Figure({ value, label }) {
  return (
    <div>
      <p className="big" style={{ fontSize: "2.25rem" }}>{value}</p>
      <p className="small muted">{label}</p>
    </div>
  );
}
