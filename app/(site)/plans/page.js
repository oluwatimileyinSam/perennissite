import Link from "next/link";
import Notice from "@/components/Notice";
import { getMember, isActive } from "@/lib/auth";
import { getSettings, money, planDays } from "@/lib/settings";
import { PLANS, PLAN_ORDER, planPrice } from "@/lib/plans";

export const metadata = { title: "Plans" };
export const dynamic = "force-dynamic";

export default async function PlansPage({ searchParams }) {
  const params = await searchParams;
  const [member, settings] = await Promise.all([getMember().catch(() => null), getSettings()]);
  const days = planDays(settings);
  const next = (plan) => (member ? `/pay?plan=${plan}` : `/signup?next=${encodeURIComponent(`/pay?plan=${plan}`)}`);

  return (
    <>
      <section className="dark">
        <div className="wrap split" style={{ paddingTop: 56, paddingBottom: 72, alignItems: "end" }}>
          <div className="stack">
            <h1>Pick a plan, pay, and you&apos;re in</h1>
            <p className="muted measure">
              Every plan runs for {days} days. Pay by USDT or bank transfer. We check each payment by hand, and your
              picks open as soon as it&apos;s confirmed.
            </p>
          </div>
          <ol className="num" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12 }}>
            {["Choose football, basketball or both", "Pay by USDT or bank transfer", "We confirm it and your picks open"].map((text, i) => (
              <li key={text} style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <span className="big" style={{ fontSize: "2rem", color: "var(--accent-on-brand)", width: 28 }}>{i + 1}</span>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="wrap page-top stack-l">
        <Notice params={params} />
        {member && isActive(member) && member.role !== "admin" && (
          <p className="alert alert-info">
            You have the {PLANS[member.plan]?.short || "Both"} plan until {member.paid_until}. Paying again adds {days} days.
          </p>
        )}
        <section className="split" aria-label="Plans" style={{ gap: 16, alignItems: "stretch" }}>
          <PlanCard plan="both" settings={settings} href={next("both")} big days={days} />
          <div className="stack" style={{ gap: 16 }}>
            {PLAN_ORDER.slice(1).map((key) => (
              <PlanCard key={key} plan={key} settings={settings} href={next(key)} days={days} />
            ))}
          </div>
        </section>
        {!member && (
          <p className="muted">
            You need an account before you pay, so we can link your payment to you.{" "}
            <Link href="/login?next=/plans"><strong>Log in</strong></Link> if you already have one.
          </p>
        )}
      </div>
    </>
  );
}

function PlanCard({ plan, settings, href, big = false, days }) {
  const ngn = money(planPrice(settings, plan, "NGN"), "NGN");
  const usdt = money(planPrice(settings, plan, "USDT"), "USDT");
  const open = Boolean(ngn || usdt);
  return (
    <article className={big ? "card-l stack" : "card stack"} style={{ gap: 12, flex: 1 }}>
      <h2 style={{ fontSize: big ? "2.5rem" : "2rem" }}>{PLANS[plan].name}</h2>
      <p className="big num" style={{ fontSize: big ? "4rem" : "2.25rem" }}>{ngn || usdt || "Price coming soon"}</p>
      {ngn && usdt && <p className="small muted">or {usdt}, for {days} days</p>}
      <p className={big ? "" : "small muted"}>{PLANS[plan].blurb}</p>
      {open ? (
        <Link className={`btn ${big ? "btn-accent" : "btn-line"}`} href={href} style={{ alignSelf: "flex-start" }}>
          Pay for {PLANS[plan].short.toLowerCase()}
        </Link>
      ) : (
        <p className="small muted">Payments for this plan open soon.</p>
      )}
    </article>
  );
}
