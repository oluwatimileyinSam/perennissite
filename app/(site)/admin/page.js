import Link from "next/link";
import Notice from "@/components/Notice";
import SubmitButton from "@/components/SubmitButton";
import { query } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings, money } from "@/lib/settings";
import { PLANS, PLAN_ORDER } from "@/lib/plans";
import { proofLink } from "@/lib/storage";
import {
  approvePayment, cancelMember, extendMember, rejectPayment, saveSettings, setBlocked,
} from "@/lib/actions/admin";

export const metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

const TABS = { payments: "Payments", members: "Members", settings: "Settings" };

function when(value) {
  return new Date(value).toLocaleString("en-GB", {
    timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

export default async function AdminPage({ searchParams }) {
  const params = await searchParams;
  await requireAdmin();
  const tab = TABS[params?.tab] ? params.tab : "payments";
  const counts = (await query(
    `select (select count(*)::int from public.payments where status = 'submitted') as waiting,
            (select count(*)::int from public.members where status = 'active' and role = 'member') as active,
            (select count(*)::int from public.members) as members`
  ))[0];

  return (
    <div className="wrap page-top stack-l">
      <h1 style={{ fontSize: "3.5rem" }}>Admin</h1>
      <Notice params={params} />
      <div className="num" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16 }}>
        <Figure value={counts.waiting} label="payments waiting" />
        <Figure value={counts.active} label="active members" />
        <Figure value={counts.members} label="accounts" />
      </div>
      <nav aria-label="Admin sections" className="segmented segmented-light" style={{ alignSelf: "flex-start" }}>
        {Object.entries(TABS).map(([key, label]) => (
          <Link key={key} href={`/admin?tab=${key}`} aria-current={key === tab ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      {tab === "payments" && <Payments />}
      {tab === "members" && <Members search={typeof params?.q === "string" ? params.q.slice(0, 100) : ""} />}
      {tab === "settings" && <Settings />}
    </div>
  );
}

function Figure({ value, label }) {
  return (
    <div className="card">
      <p className="big" style={{ fontSize: "2.5rem" }}>{value}</p>
      <p className="small muted">{label}</p>
    </div>
  );
}

async function Payments() {
  const rows = await query(
    `select p.*, m.email, m.full_name, m.phone, m.paid_until
       from public.payments p join public.members m on m.user_id = p.user_id
      order by (p.status = 'submitted') desc, p.created_at desc limit 100`
  );
  if (!rows.length) return <div className="empty"><p className="muted">No payments yet.</p></div>;
  const links = await Promise.all(rows.map((row) => (row.status === "submitted" ? proofLink(row.proof_path) : null)));
  return (
    <div className="table-wrap">
      <table className="t" style={{ minWidth: 980 }}>
        <thead>
          <tr>
            <th scope="col">When</th><th scope="col">Member</th><th scope="col">Plan</th><th scope="col">Method</th>
            <th scope="col" className="r">Amount</th><th scope="col">Reference</th><th scope="col">Status</th><th scope="col"><span className="hide-sm">Action</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id}>
              <td>{when(row.created_at)}</td>
              <td><p style={{ fontWeight: 600 }}>{row.full_name || "-"}</p><p className="small muted">{row.email}{row.phone ? `, ${row.phone}` : ""}</p></td>
              <td>{PLANS[row.plan]?.short || row.plan}</td>
              <td>{row.method === "usdt" ? "USDT" : "Bank"}</td>
              <td className="r">{money(row.amount, row.currency)}</td>
              <td style={{ maxWidth: 260, wordBreak: "break-all" }}>
                {row.reference}
                {row.method === "usdt" && row.reference && (
                  <p className="small"><a href={`https://tronscan.org/#/transaction/${encodeURIComponent(row.reference)}`} target="_blank" rel="noopener noreferrer">Check on Tronscan</a></p>
                )}
                {links[i] && <p className="small"><a href={links[i]} target="_blank" rel="noopener noreferrer">View proof (link works 10 minutes)</a></p>}
              </td>
              <td>{row.status === "submitted" ? "Waiting" : row.status === "approved" ? "Approved" : "Rejected"}</td>
              <td>
                {row.status === "submitted" && (
                  <div style={{ display: "flex", gap: 8 }}>
                    <form action={approvePayment}>
                      <input type="hidden" name="payment_id" value={row.id} />
                      <SubmitButton className="btn btn-brand btn-small" pending="Approving…">Approve</SubmitButton>
                    </form>
                    <form action={rejectPayment}>
                      <input type="hidden" name="payment_id" value={row.id} />
                      <SubmitButton className="btn btn-danger btn-small" pending="Rejecting…">Reject</SubmitButton>
                    </form>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Members({ search }) {
  const rows = await query(
    `select * from public.members
      where $1 = '' or email ilike '%' || $1 || '%' or full_name ilike '%' || $1 || '%' or phone ilike '%' || $1 || '%'
      order by (status = 'active') desc, paid_until asc nulls last, created_at desc limit 200`,
    [search]
  );
  return (
    <div className="stack">
      <form className="filters" method="get" action="/admin">
        <input type="hidden" name="tab" value="members" />
        <label className="field">Search<input name="q" defaultValue={search} placeholder="Email, name or phone" /></label>
        <button className="btn btn-brand btn-small" type="submit">Search members</button>
      </form>
      <div className="table-wrap">
        <table className="t" style={{ minWidth: 1000 }}>
          <thead>
            <tr><th scope="col">Member</th><th scope="col">Plan</th><th scope="col">Status</th><th scope="col">Until</th><th scope="col">Add days</th><th scope="col">Other</th></tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.user_id}>
                <td><p style={{ fontWeight: 600 }}>{row.full_name || "-"}{row.role === "admin" ? " (admin)" : ""}</p><p className="small muted">{row.email}{row.phone ? `, ${row.phone}` : ""}</p></td>
                <td>{PLANS[row.plan]?.short || "-"}</td>
                <td>{row.status}</td>
                <td>{row.paid_until || "-"}</td>
                <td>
                  {row.role !== "admin" && (
                    <form action={extendMember} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <input type="hidden" name="user_id" value={row.user_id} />
                      <select name="plan" defaultValue={row.plan || "both"} aria-label="Plan" style={{ minHeight: 44, borderRadius: 6, border: "1px solid var(--line-strong)" }}>
                        {PLAN_ORDER.map((key) => <option key={key} value={key}>{PLANS[key].short}</option>)}
                      </select>
                      <input name="days" type="number" min={1} max={400} defaultValue={30} aria-label="Days" style={{ width: 72, minHeight: 44, borderRadius: 6, border: "1px solid var(--line-strong)", padding: "0 8px" }} />
                      <SubmitButton className="btn btn-brand btn-small" pending="Adding…">Add</SubmitButton>
                    </form>
                  )}
                </td>
                <td>
                  {row.role !== "admin" && (
                    <div style={{ display: "flex", gap: 8 }}>
                      {row.status === "active" && (
                        <form action={cancelMember}>
                          <input type="hidden" name="user_id" value={row.user_id} />
                          <SubmitButton className="btn btn-line btn-small" pending="Cancelling…">Cancel plan</SubmitButton>
                        </form>
                      )}
                      <form action={setBlocked}>
                        <input type="hidden" name="user_id" value={row.user_id} />
                        <input type="hidden" name="block" value={row.status === "blocked" ? "0" : "1"} />
                        <SubmitButton className="btn btn-line btn-small" pending="Saving…">{row.status === "blocked" ? "Unblock" : "Block"}</SubmitButton>
                      </form>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

async function Settings() {
  const s = await getSettings();
  const group = (title, fields) => (
    <fieldset className="card form-stack" style={{ border: 0, margin: 0 }}>
      <legend className="big" style={{ fontSize: "1.75rem", padding: 0, marginBottom: 8 }}>{title}</legend>
      {fields.map(([key, label, placeholder, type]) => (
        <label className="field" key={key}>
          {label}
          <input name={key} type={type || "text"} defaultValue={s[key]} placeholder={placeholder} maxLength={300} inputMode={key.startsWith("price_") ? "decimal" : undefined} />
        </label>
      ))}
    </fieldset>
  );
  return (
    <form action={saveSettings} className="stack" style={{ maxWidth: 760 }}>
      <p className="muted">Leave a price empty to close payments for that plan and currency.</p>
      {group("Prices", [
        ["price_ngn_both", "Both, in naira", "15000"], ["price_usdt_both", "Both, in USDT", "10"],
        ["price_ngn_football", "Football, in naira", ""], ["price_usdt_football", "Football, in USDT", ""],
        ["price_ngn_basketball", "Basketball, in naira", ""], ["price_usdt_basketball", "Basketball, in USDT", ""],
        ["plan_days", "Days per payment", "30"],
      ])}
      {group("USDT", [["usdt_network", "Network", "TRC20"], ["usdt_address", "Wallet address", ""]])}
      {group("Bank transfer", [["bank_name", "Bank", ""], ["account_name", "Account name", "Perennis Fons Holdings Limited"], ["account_number", "Account number", ""]])}
      {group("Site", [
        ["telegram_url", "Telegram username or t.me link", "@perennis"],
        ["results_start_date", "Results record starts on (launch day)", "", "date"],
      ])}
      <SubmitButton className="btn btn-accent" pending="Saving…">Save settings</SubmitButton>
    </form>
  );
}
