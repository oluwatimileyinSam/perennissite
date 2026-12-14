import Link from "next/link";
import Notice from "@/components/Notice";
import { query } from "@/lib/db";
import { isActive, requireUser } from "@/lib/auth";
import { logOut } from "@/lib/actions/auth";
import { money } from "@/lib/settings";

export const metadata = { title: "Your account" };
export const dynamic = "force-dynamic";

const STATUS = {
  active: "Active",
  pending: "Waiting for payment",
  expired: "Expired",
  blocked: "Blocked",
};

export default async function AccountPage({ searchParams }) {
  const params = await searchParams;
  const member = await requireUser("/account");
  const payments = await query(
    `select id, method, amount, currency, reference, status, created_at
       from public.payments where user_id = $1
      order by created_at desc limit 20`,
    [member.user_id]
  );
  const waiting = payments.some((payment) => payment.status === "submitted");

  return (
    <div className="wrap section stack">
      <h1>Your account</h1>
      <Notice params={params} />
      <div className="grid grid-3">
        <div className="kpi">
          <div className="kpi-label">Membership</div>
          <div className="kpi-value" style={{ fontSize: 24 }}>
            {member.role === "admin" ? "Admin" : waiting && !isActive(member) ? "Under review" : STATUS[member.status]}
          </div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Access until</div>
          <div className="kpi-value" style={{ fontSize: 24 }}>{member.paid_until || "-"}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Signed in as</div>
          <div style={{ fontWeight: 600, wordBreak: "break-all" }}>{member.email}</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {isActive(member) ? (
          <Link href="/picks" className="btn btn-green">Today&apos;s picks</Link>
        ) : (
          <Link href="/join" className="btn btn-gold">Pay to unlock</Link>
        )}
        <Link href="/join" className="btn btn-outline">Extend membership</Link>
        <Link href="/forgot" className="btn btn-outline">Change password</Link>
        <form action={logOut}><button className="btn btn-outline" type="submit">Log out</button></form>
      </div>

      <h2>Payments</h2>
      {payments.length ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Method</th><th className="num">Amount</th><th>Reference</th><th>Status</th></tr></thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>{new Date(payment.created_at).toLocaleDateString("en-GB", { timeZone: "Africa/Lagos" })}</td>
                  <td>{payment.method === "usdt" ? "USDT" : "Bank"}</td>
                  <td className="num">{money(payment.amount, payment.currency)}</td>
                  <td style={{ wordBreak: "break-all" }}>{payment.reference}</td>
                  <td>
                    <span className={`tag ${payment.status === "approved" ? "status-won" : payment.status === "rejected" ? "status-lost" : "status-pending"}`}>
                      {payment.status === "submitted" ? "Under review" : payment.status === "approved" ? "Approved" : "Rejected"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted">No payments yet.</p>
      )}
    </div>
  );
}
