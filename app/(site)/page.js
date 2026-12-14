import Link from "next/link";
import { getMember, isActive } from "@/lib/auth";
import { lagosToday, shiftDate, shortDate } from "@/lib/dates";
import { pct } from "@/lib/markets";
import { dayPickCount, settledResults, summarise } from "@/lib/picks";
import { getSettings, money } from "@/lib/settings";
import { PicksTable } from "@/components/PickTables";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const today = lagosToday();
  const [member, rows, todayCount, settings] = await Promise.all([
    getMember().catch(() => null),
    settledResults(today, 30).catch(() => []),
    dayPickCount(today).catch(() => 0),
    getSettings().catch(() => ({})),
  ]);
  const month = summarise(rows);
  const yesterday = shiftDate(today, -1);
  const yesterdayRows = rows.filter((row) => row.prediction_date === yesterday && row.board_type === "daily_picks");
  const active = isActive(member);
  const price = money(settings.price_ngn, "NGN") || money(settings.price_usdt, "USDT");

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="eyebrow">Perennis Prediction</div>
          <h1>Football picks built on data, posted every morning.</h1>
          <p>
            Our model reads form, goals, injuries, rest days and the market, then posts only the picks
            with a 70% chance or better. Every result is public.
          </p>
          <div className="hero-actions">
            {active ? (
              <Link href="/picks" className="btn btn-gold">Today&apos;s picks</Link>
            ) : (
              <Link href={member ? "/join" : "/signup"} className="btn btn-gold">Join now{price ? ` · ${price}` : ""}</Link>
            )}
            <Link href="/results" className="btn btn-outline" style={{ color: "#fff", borderColor: "#fff" }}>See the record</Link>
          </div>
        </div>
      </section>

      <div className="wrap section stack">
        <div className="grid grid-4">
          <div className="kpi"><div className="kpi-value">{todayCount}</div><div className="kpi-label">Picks today</div></div>
          <div className="kpi"><div className="kpi-value">{month.settled}</div><div className="kpi-label">Picks settled, last 30 days</div></div>
          <div className="kpi"><div className="kpi-value">{pct(month.winRate)}</div><div className="kpi-label">Hit rate, last 30 days</div></div>
          <div className="kpi"><div className="kpi-value">07:45</div><div className="kpi-label">Picks posted daily (WAT)</div></div>
        </div>

        <section className="stack">
          <div>
            <h2 style={{ marginBottom: 2 }}>Yesterday&apos;s results</h2>
            <p className="muted small">{shortDate(yesterday)}. Free to view.</p>
          </div>
          {yesterdayRows.length ? (
            <PicksTable rows={yesterdayRows} showStatus />
          ) : (
            <div className="card"><p className="muted" style={{ margin: 0 }}>No settled picks for yesterday yet.</p></div>
          )}
        </section>

        {!active && (
          <section className="locked">
            <div className="card blur" aria-hidden="true">
              <h3>Today&apos;s picks</h3>
              <p>Arsenal vs Chelsea · Over 1.5 · 84%</p>
              <p>Napoli vs Lazio · Home or Draw · 81%</p>
              <p>Ajax vs PSV · Both teams to score · 77%</p>
            </div>
            <div className="locked-overlay">
              <div className="center stack" style={{ gap: 10 }}>
                <b>{todayCount ? `${todayCount} picks are ready for today` : "Today's picks go up at 07:45 WAT"}</b>
                <Link href={member ? "/join" : "/signup"} className="btn btn-green">Unlock with membership</Link>
              </div>
            </div>
          </section>
        )}

        <section className="stack">
          <h2>What members get</h2>
          <div className="grid grid-3">
            <div className="card"><h3>Daily picks</h3><p className="muted">One pick per match, 70% chance and up, with the odds and the minimum price worth taking.</p></div>
            <div className="card"><h3>Value picks</h3><p className="muted">Bigger odds where our chance beats the bookmaker. Fewer wins, bigger pay-outs.</p></div>
            <div className="card"><h3>SportyBet codes</h3><p className="muted">Load a booking code and the slip is built for you. You stake in your own account.</p></div>
          </div>
        </section>

        <section className="steps" aria-label="How to join">
          <div className="step"><b>Create your account</b><p className="small muted">Email and password. Takes a minute.</p></div>
          <div className="step"><b>Pay by USDT or bank</b><p className="small muted">Then send us the reference.</p></div>
          <div className="step"><b>Get approved</b><p className="small muted">Picks unlock as soon as we confirm.</p></div>
        </section>
      </div>
    </>
  );
}
