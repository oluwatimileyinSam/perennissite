import Link from "next/link";
import { requireActive } from "@/lib/auth";
import { lagosToday, prettyDate, shiftDate } from "@/lib/dates";
import { MARKET_GROUPS } from "@/lib/markets";
import { dayBoards } from "@/lib/picks";
import { Board, BookingCodes, PicksTable, ValuePicks } from "@/components/PickTables";

export const metadata = { title: "Picks" };
export const dynamic = "force-dynamic";

const DAYS = [
  { key: "yesterday", label: "Yesterday", shift: -1 },
  { key: "today", label: "Today", shift: 0 },
  { key: "tomorrow", label: "Tomorrow", shift: 1 },
];
const SORTS = {
  time: "Kickoff time",
  chance: "Highest chance",
  odds: "Highest odds",
};

function href(params) {
  return `/picks?${new URLSearchParams(params).toString()}`;
}

export default async function PicksPage({ searchParams }) {
  const params = await searchParams;
  await requireActive("/picks");

  const sport = params?.sport === "basketball" ? "basketball" : "football";
  const day = DAYS.find((d) => d.key === params?.day) || DAYS[1];
  const sort = SORTS[params?.sort] ? params.sort : "time";
  const market = MARKET_GROUPS.includes(params?.market) ? params.market : "";
  const date = shiftDate(lagosToday(), day.shift);
  const keep = { sport, day: day.key, sort, ...(market ? { market } : {}) };

  return (
    <div className="wrap section stack">
      <div className="tabs" role="tablist" aria-label="Sport">
        <Link href={href({ ...keep, sport: "football" })} className={`tab ${sport === "football" ? "active" : ""}`}>Football</Link>
        <Link href={href({ ...keep, sport: "basketball" })} className={`tab ${sport === "basketball" ? "active" : ""}`}>Basketball</Link>
      </div>

      {sport === "basketball" ? (
        <div className="card stack">
          <h2>Basketball is coming soon</h2>
          <p className="muted">
            The basketball model is in final testing. Your membership includes it at no extra cost
            the day it goes live.
          </p>
        </div>
      ) : (
        <Football date={date} day={day} keep={keep} sort={sort} market={market} />
      )}
    </div>
  );
}

async function Football({ date, day, keep, sort, market }) {
  const data = await dayBoards(date);
  const settled = day.shift < 0;
  let daily = market ? data.daily.filter((row) => row.group === market) : data.daily;
  if (sort === "chance") daily = [...daily].sort((a, b) => b.probability - a.probability);
  if (sort === "odds") daily = [...daily].sort((a, b) => (b.odds || 0) - (a.odds || 0));
  const empty = !data.daily.length && !data.value.length && data.boards.every((b) => !b.legs.length);

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "end" }}>
        <div>
          <div className="eyebrow">Football</div>
          <h1 style={{ marginBottom: 4 }}>{prettyDate(date)}</h1>
          <p className="muted small">Times are Lagos time (WAT). Only take a pick if your bookmaker pays at least Min.</p>
        </div>
        <div className="tabs">
          {DAYS.map((d) => (
            <Link key={d.key} href={href({ ...keep, day: d.key })} className={`tab ${d.key === day.key ? "active" : ""}`}>
              {d.label}
            </Link>
          ))}
        </div>
      </div>

      {empty ? (
        <div className="card">
          <h3>No picks posted for this day yet</h3>
          <p className="muted">
            Picks go up every morning at about 07:45 WAT. {day.shift > 0 ? "Tomorrow's list appears tomorrow morning." : ""}
          </p>
        </div>
      ) : (
        <>
          <section className="stack">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "end" }}>
              <div>
                <h2 style={{ marginBottom: 2 }}>All picks</h2>
                <p className="muted small">{daily.length} picks, one per match, 70% chance and up.</p>
              </div>
              <form className="filters" method="get" action="/picks">
                <input type="hidden" name="sport" value="football" />
                <input type="hidden" name="day" value={day.key} />
                <label>
                  Sort by
                  <select name="sort" defaultValue={sort}>
                    {Object.entries(SORTS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </label>
                <label>
                  Market
                  <select name="market" defaultValue={market}>
                    <option value="">All markets</option>
                    {MARKET_GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}
                  </select>
                </label>
                <button className="btn btn-green btn-small" type="submit">Apply</button>
              </form>
            </div>
            {daily.length ? <PicksTable rows={daily} showStatus={settled} /> : <p className="muted">No picks in this market.</p>}
          </section>

          {data.value.length > 0 && (
            <section className="stack">
              <div>
                <h2 style={{ marginBottom: 2 }}>Value picks</h2>
                <p className="muted small">Bigger odds where our chance beats the bookmaker&apos;s price. Lower hit rate, higher pay-out. Stake small.</p>
              </div>
              <ValuePicks rows={data.value} showStatus={settled} />
              <BookingCodes codes={data.valueCodes} legs={[...data.value].sort((a, b) => b.probability - a.probability)} />
            </section>
          )}

          <section className="stack">
            <div className="panel-green">
              <h2 style={{ marginBottom: 4 }}>Build your slip</h2>
              <p style={{ color: "#d9e5e0", margin: 0 }}>
                Load a booking code on SportyBet and the same legs land on your slip. You place the bet in your own account.
                SportyBet odds can differ from ours, and a leg SportyBet does not offer is left out of the code.
              </p>
            </div>
            {data.boards.map((board) => <Board key={board.key} board={board} showStatus={settled} />)}
          </section>
        </>
      )}
    </>
  );
}
