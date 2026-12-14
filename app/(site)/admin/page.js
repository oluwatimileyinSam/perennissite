import Link from "next/link";
import Notice from "@/components/Notice";
import { query } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings, money } from "@/lib/settings";
import {
  approvePayment,
  extendMember,
  rejectPayment,
  saveSettings,
  setMemberStatus,
} from "@/lib/actions/admin";

export const metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

const TABS = { payments: "Payments", members: "Members", settings: "Settings" };

function when(value) {
  return new Date(value).toLocaleString("en-GB", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function AdminPage({ searchParams }) {
  const params = await searchParams;
  await requireAdmin();
  const tab = TABS[params?.tab] ? params.tab : "payments";

  const counts = (await query(
    `select
       (select count(*)::int from public.payments where status = 'submitted') as waiting,
       (select count(*)::int from public.members where status = 'active' and role = 'member') as active,
       (select count(*)::int from public.members) as members`
  ))[0];

  return (
    <div className="wrap section stack">
      <h1>Admin</h1>
      <Notice params={params} />
      <div className="grid grid-3">
        <div className="kpi"><div className="kpi-value">{counts.waiting}</div><div className="kpi-label">Payments waiting</div></div>
        <div className="kpi"><div className="kpi-value">{counts.active}</div><div className="kpi-label">Active members</div></div>
        <div className="kpi"><div className="kpi-value">{counts.members}</div><div className="kpi-label">Accounts</div></div>
      </div>
      <div className="tabs">
        {Object.entries(TABS).map(([key, label]) => (
          <Link key={key} href={`/admin?tab=${key}`} className={`tab ${key === tab ? "active" : ""}`}>{label}</Link>
        ))}
      </div>
      {tab === "payments" && <Payments />}
      {tab === "members" && <Members search={typeof params?.q === "string" ? params.q.slice(0, 100) : ""} />}
      {tab === "settings" && <Settings />}
    </div>
  );
}

async function Payments() {
  const rows = await query(
    `select p.*, m.email, m.full_name, m.phone, m.paid_until
       from public.payments p join public.members m on m.user_id = p.user_id
      order by (p.status = 'submitted') desc, p.created_at desc
      limit 100`
  );
  if (!rows.length) return <p className="muted">No payments yet.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>When</th><th>Member</th><th>Method</th><th className="num">Amount</th><th>Reference</th><th>Status</th><th></th></tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{when(row.created_at)}</td>
              <td>
                <div className="match">{row.full_name || "-"}</div>
                <span className="league">{row.email}{row.phone ? ` · ${row.phone}` : ""}</span>
              </td>
              <td>{row.method === "usdt" ? "USDT" : "Bank"}</td>
              <td className="num">{money(row.amount, row.currency)}</td>
              <td style={{ wordBreak: "break-all", maxWidth: 260 }}>
                {row.reference}
                {row.note && <div className="league">{row.note}</div>}
              </td>
              <td>
                <span className={`tag ${row.status === "approved" ? "status-won" : row.status === "rejected" ? "status-lost" : "status-pending"}`}>
                  {row.status}
                </span>
              </td>
              <td>
                {row.status === "submitted" && (
                  <div style={{ display: "flex", gap: 6 }}>
                    <form action={approvePayment}>
                      <input type="hidden" name="payment_id" value={row.id} />
                      <button className="btn btn-green btn-small" type="submit">Approve</button>
                    </form>
                    <form action={rejectPayment}>
                      <input type="hidden" name="payment_id" value={row.id} />
                      <button className="btn btn-red btn-small" type="submit">Reject</button>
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
      order by created_at desc limit 200`,
    [search]
  );
  return (
    <div className="stack">
      <form className="filters" method="get" action="/admin">
        <input type="hidden" name="tab" value="members" />
        <label>Search<input name="q" defaultValue={search} placeholder="Email, name or phone" /></label>
        <button className="btn btn-green btn-small" type="submit">Search</button>
      </form>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Member</th><th>Status</th><th>Until</th><th>Add days</th><th>Change status</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.user_id}>
                <td>
                  <div className="match">{row.full_name || "-"} {row.role === "admin" && <span className="tag">admin</span>}</div>
                  <span className="league">{row.email}{row.phone ? ` · ${row.phone}` : ""}</span>
                </td>
                <td>{row.status}</td>
                <td>{row.paid_until || "-"}</td>
                <td>
                  {row.role !== "admin" && (
                    <form action={extendMember} style={{ display: "flex", gap: 6 }}>
                      <input type="hidden" name="user_id" value={row.user_id} />
                      <input name="days" type="number" min={1} max={400} defaultValue={30} style={{ width: 80 }} />
                      <button className="btn btn-green btn-small" type="submit">Add</button>
                    </form>
                  )}
                </td>
                <td>
                  {row.role !== "admin" && (
                    <form action={setMemberStatus} style={{ display: "flex", gap: 6 }}>
                      <input type="hidden" name="user_id" value={row.user_id} />
                      <select name="status" defaultValue={row.status} style={{ width: "auto" }}>
                        <option value="active">active</option>
                        <option value="pending">pending</option>
                        <option value="expired">expired</option>
                        <option value="blocked">blocked</option>
                      </select>
                      <button className="btn btn-outline btn-small" type="submit">Save</button>
                    </form>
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
  const settings = await getSettings();
  const fields = [
    ["plan_name", "Plan name", "Perennis bundle: football and basketball"],
    ["plan_days", "Days per payment", "30"],
    ["price_ngn", "Price in naira (numbers only)", "15000"],
    ["price_usdt", "Price in USDT (numbers only)", "10"],
    ["usdt_network", "USDT network", "TRC20"],
    ["usdt_address", "USDT wallet address", ""],
    ["bank_name", "Bank name", ""],
    ["account_name", "Account name", "Perennis Fons Holdings Limited"],
    ["account_number", "Account number", ""],
  ];
  return (
    <form action={saveSettings} className="card form" style={{ maxWidth: 640 }}>
      <p className="small muted">
        Members see these on the Join page. Leave a price empty to hide that payment method.
      </p>
      {fields.map(([key, label, placeholder]) => (
        <label className="field" key={key}>
          {label}
          <input name={key} defaultValue={settings[key]} placeholder={placeholder} maxLength={300} />
        </label>
      ))}
      <button className="btn btn-green" type="submit">Save settings</button>
    </form>
  );
}
