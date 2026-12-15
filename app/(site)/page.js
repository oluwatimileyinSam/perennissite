import Link from "next/link";
import Calibration from "@/components/Calibration";
import { Icon, Meter } from "@/components/ui";
import { getMember, isActive } from "@/lib/auth";
import { lagosToday, shiftDate, shortDate } from "@/lib/dates";
import { footballPickCount } from "@/lib/picks";
import { byBand, settledRecord, summarise } from "@/lib/record";
import { getSettings, money, resultsStart } from "@/lib/settings";
import { PLANS, PLAN_ORDER, planPrice } from "@/lib/plans";

export const dynamic = "force-dynamic";

const PITCH = (
  <svg className="hero-pitch" aria-hidden="true" width="100%" height="100%" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice">
    <g fill="none" stroke="#13294A" strokeWidth="2">
      <rect x="40" y="40" width="1120" height="560" />
      <line x1="600" y1="40" x2="600" y2="600" />
      <circle cx="600" cy="320" r="92" />
      <rect x="40" y="180" width="160" height="280" />
      <rect x="1000" y="180" width="160" height="280" />
    </g>
  </svg>
);

export default async function HomePage() {
  const today = lagosToday();
  const settings = await getSettings().catch(() => ({}));
  const [member, record, todayCount] = await Promise.all([
    getMember().catch(() => null),
    settledRecord(today, { startDate: resultsStart(settings) }).catch(() => []),
    footballPickCount(today).catch(() => 0),
  ]);
  const all = summarise(record);
  const bands = byBand(record);
  const yesterday = shiftDate(today, -1);
  const yRows = record.filter((row) => row.prediction_date === yesterday).slice(0, 5);
  const ySum = summarise(yRows);
  const active = isActive(member);

  return (
    <>
      <section className="dark hero">
        {PITCH}
        <div className="wrap hero-body split" style={{ alignItems: "center", gap: 64 }}>
          <div className="stack-l">
            <h1 style={{ fontSize: "clamp(2.5rem, 5vw, 4rem)" }}>
              Every pick comes with its chance. Every result stays on the record.
            </h1>
            <p className="muted measure" style={{ fontSize: "1.1875rem" }}>
              Each morning our models rate the day&apos;s football and basketball fixtures and post only
              what they give a 70% chance or better. You see the chance, the odds and the bookmaker
              before you bet, and the result the next day, won or lost.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}>
              {active ? (
                <Link className="btn btn-sky" href="/picks">See today&apos;s picks</Link>
              ) : (
                <Link className="btn btn-brand" href="/plans">See plans and prices</Link>
              )}
              <Link className="link-strong" href="/results">Check the full record</Link>
            </div>
          </div>
          <section className="panel-dark" aria-labelledby="yd">
            <div className="row-between">
              <h2 id="yd" style={{ fontSize: "1.75rem" }}>Yesterday, settled</h2>
              <p className="small muted">{shortDate(yesterday)}</p>
            </div>
            {yRows.length ? (
              <>
                <div>
                  {yRows.map((row) => (
                    <div className="board-row" key={row.key}>
                      <div className="stack" style={{ gap: 6 }}>
                        <p className="big" style={{ fontSize: "2.5rem" }}>
                          {Math.round(row.probability * 100)}<span style={{ fontSize: "1.25rem" }}>%</span>
                        </p>
                        <Meter chance={row.probability * 100} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontWeight: 600 }}>{row.selection}</p>
                        <p className="small muted">
                          {row.home_team} vs {row.away_team}{Number(row.odds) > 0 ? `, ${Number(row.odds).toFixed(2)} ${row.bookmaker || ""}` : ", no price posted"}
                        </p>
                      </div>
                      <p className={`res-on-brand ${row.status}`}>
                        <Icon name={row.status === "won" ? "check" : "cross"} />
                        {row.status === "won" ? "Won" : "Lost"}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="small muted" style={{ paddingTop: 16 }}>
                  {ySum.won} won, {ySum.lost} lost. Free to view. Today&apos;s picks are for members.
                </p>
              </>
            ) : (
              <p className="muted" style={{ paddingTop: 16 }}>
                No settled picks for yesterday yet. Results go up the morning after each match day.
              </p>
            )}
          </section>
        </div>
      </section>

      <div>
        <section style={{ background: "var(--surface)", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
          <div className="wrap stat-strip num">
            <Stat value={all.settled} label="picks settled since launch" />
            <Stat value={all.winRate == null ? "-" : `${Math.round(all.winRate * 100)}%`} label="of them won" />
            <Stat value={todayCount} label="football picks today" />
            <Stat value="07:45" label="picks posted, Lagos time" />
          </div>
        </section>

        <section className="wrap section split" style={{ gap: 64 }}>
          <div className="stack">
            <h2>From fixture to pick, every morning</h2>
            <p className="muted">The same steps run every day for every league we cover. Nothing is picked by hand.</p>
            <Link className="link-strong" href="/how-it-works">Read how it works</Link>
          </div>
          <ol className="steps">
            <Step icon="chart" when="Step 1, before the morning" title="The models rate every fixture">
              Recent form, goals or points, injuries, rest days, and where the betting market sits.
            </Step>
            <Step icon="filter" when="Step 2, by 07:45 Lagos time" title="Only the strong picks get posted">
              One pick per match, 70% chance or better, real odds of 1.20 and up, with the bookmaker named.
            </Step>
            <Step icon="settle" when="Step 3, the next morning" title="Every result goes on the record">
              Settled from the final score, won or lost, and added to the public record.
            </Step>
          </ol>
        </section>

        <section className="wrap section split" style={{ alignItems: "center", gap: 64 }}>
          <div className="stack">
            <h2>Does a 75% pick really win three times in four?</h2>
            <p className="muted">
              Ask any tipster. Here the results page answers it for every chance band, from launch day,
              straight from the database.
            </p>
            <Link className="link-strong" href="/results">See the record by chance band</Link>
          </div>
          <div className="card-l">
            {all.settled ? (
              <Calibration bands={bands} />
            ) : (
              <p className="muted">The chart fills in as picks are settled, starting from launch day.</p>
            )}
          </div>
        </section>

        <section className="wrap section">
          <div className="card-l split" style={{ alignItems: "center" }}>
            <div className="stack">
              <h2>Football, basketball, or both</h2>
              <p className="muted">Pay by USDT or bank transfer. Your picks open as soon as we confirm the payment.</p>
              <Link className="btn btn-brand" href="/plans" style={{ alignSelf: "flex-start" }}>Choose a plan</Link>
            </div>
            <div className="num">
              {PLAN_ORDER.map((key, i) => {
                const price = money(planPrice(settings, key, "NGN"), "NGN") || money(planPrice(settings, key, "USDT"), "USDT");
                return (
                  <p
                    key={key}
                    className="row-between"
                    style={{ padding: "16px 0", borderBottom: i < 2 ? "1px solid var(--brand-line)" : 0, alignItems: "baseline" }}
                  >
                    <span style={{ fontWeight: i === 0 ? 600 : 400 }}>{PLANS[key].short}</span>
                    <span className="big" style={{ fontSize: i === 0 ? "2rem" : "1.5rem" }}>{price || "Price coming soon"}</span>
                  </p>
                );
              })}
              <p className="small muted">Each plan runs for 30 days.</p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

function Stat({ value, label }) {
  return (
    <div className="stack" style={{ gap: 4 }}>
      <p className="big" style={{ fontSize: "3.5rem" }}>{value}</p>
      <p className="small muted">{label}</p>
    </div>
  );
}

function Step({ icon, when, title, children }) {
  return (
    <li className="card step">
      <span className="step-icon"><Icon name={icon} size={26} /></span>
      <div>
        <p className="small muted">{when}</p>
        <p style={{ fontWeight: 600, fontSize: "1.25rem" }}>{title}</p>
        <p className="muted">{children}</p>
      </div>
    </li>
  );
}
