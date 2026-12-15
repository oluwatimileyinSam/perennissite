import Link from "next/link";
import Notice from "@/components/Notice";
import SubmitButton from "@/components/SubmitButton";
import { safeTelegram } from "@/components/Footer";
import { query } from "@/lib/db";
import { isActive, requireUser } from "@/lib/auth";
import { logOut, setNewPassword } from "@/lib/actions/auth";
import { getSettings, money } from "@/lib/settings";
import { PLANS } from "@/lib/plans";

export const metadata = { title: "Your account" };
export const dynamic = "force-dynamic";

const STATUS = { active: "Active", pending: "No plan yet", expired: "Expired", blocked: "Blocked" };

export default async function AccountPage({ searchParams }) {
  const params = await searchParams;
  const member = await requireUser("/account");
  const [payments, settings] = await Promise.all([
    query(
      `select id, plan, method, amount, currency, reference, status, created_at
         from public.payments where user_id = $1 order by created_at desc limit 20`,
      [member.user_id]
    ),
    getSettings().catch(() => ({})),
  ]);
  const waiting = payments.some((p) => p.status === "submitted");
  const active = isActive(member);
  const telegram = safeTelegram(settings.telegram_url);
  const daysLeft = member.paid_until
    ? Math.max(0, Math.ceil((new Date(`${member.paid_until}T23:59:59+01:00`) - Date.now()) / 86400000))
    : null;
  const status = member.role === "admin" ? "Admin" : waiting && !active ? "Waiting for approval" : STATUS[member.status];

  return (
    <div className="wrap page-top stack-l">
      <div className="row-between">
        <h1 style={{ fontSize: "3rem" }}>Your account</h1>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {active ? (
            <Link className="btn btn-accent" href="/picks">See today&apos;s picks</Link>
          ) : (
            <Link className="btn btn-accent" href="/plans">Choose a plan</Link>
          )}
          {active && member.role !== "admin" && <Link className="btn btn-line" href="/plans">Extend</Link>}
          <form action={logOut}><button className="btn btn-line" type="submit">Log out</button></form>
        </div>
      </div>
      <Notice params={params} />
      <dl className="pass num" style={{ margin: 0 }}>
        <div>
          <dt>Membership</dt>
          <dd><span className={`status-dot${active ? "" : " off"}`} aria-hidden="true" />{status}</dd>
        </div>
        <div>
          <dt>Plan</dt>
          <dd>{member.role === "admin" ? "Full access" : active ? PLANS[member.plan]?.name || "Football and basketball" : "None yet"}</dd>
        </div>
        <div>
          <dt>{member.role === "admin" ? "Access" : "Access until"}</dt>
          <dd>{member.role === "admin" ? "No end date" : member.paid_until ? `${member.paid_until}${daysLeft != null ? `, ${daysLeft} day${daysLeft === 1 ? "" : "s"} left` : ""}` : "Not started"}</dd>
        </div>
        <div>
          <dt>Signed in as</dt>
          <dd className="pass-email">{String(member.email).replace("@", "@\u200b")}</dd>
        </div>
      </dl>

      <section className="split" style={{ gap: 32 }}>
        <div className="stack">
          <h2 style={{ fontSize: "2.25rem" }}>Payments</h2>
          {payments.length ? (
            <div className="table-wrap">
              <table className="t" style={{ minWidth: 560 }}>
                <thead><tr><th scope="col">Date</th><th scope="col">Plan</th><th scope="col">Method</th><th scope="col" className="r">Amount</th><th scope="col">Status</th></tr></thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td>{new Date(p.created_at).toLocaleDateString("en-GB", { timeZone: "Africa/Lagos" })}</td>
                      <td>{PLANS[p.plan]?.short || p.plan}</td>
                      <td>{p.method === "usdt" ? "USDT" : "Bank"}</td>
                      <td className="r">{money(p.amount, p.currency)}</td>
                      <td>{p.status === "submitted" ? "Waiting for approval" : p.status === "approved" ? "Approved" : "Not confirmed"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty"><p className="muted">No payments yet.</p></div>
          )}
          {telegram && (
            <p>Problem with a payment? <a href={telegram} target="_blank" rel="noopener noreferrer"><strong>Message us on Telegram</strong></a></p>
          )}
        </div>
        <form action={setNewPassword} className="card form-stack">
          <h2 style={{ fontSize: "2rem" }}>Change password</h2>
          <input type="hidden" name="from" value="account" />
          <label className="field">New password<input type="password" name="password" autoComplete="new-password" minLength={8} required /></label>
          <label className="field">Confirm new password<input type="password" name="confirm" autoComplete="new-password" minLength={8} required /></label>
          <SubmitButton pending="Saving…">Save new password</SubmitButton>
        </form>
      </section>
    </div>
  );
}
