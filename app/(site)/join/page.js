import Link from "next/link";
import Notice from "@/components/Notice";
import CopyButton from "@/components/CopyButton";
import { getMember, isActive } from "@/lib/auth";
import { getSettings, money, planDays } from "@/lib/settings";
import { submitPayment } from "@/lib/actions/member";

export const metadata = { title: "Join" };
export const dynamic = "force-dynamic";

export default async function JoinPage({ searchParams }) {
  const params = await searchParams;
  const [member, settings] = await Promise.all([getMember(), getSettings()]);
  const days = planDays(settings);
  const ngn = money(settings.price_ngn, "NGN");
  const usdt = money(settings.price_usdt, "USDT");
  const priced = Boolean(ngn || usdt);

  return (
    <div className="wrap section stack">
      <div>
        <div className="eyebrow">Membership</div>
        <h1>Join Perennis Prediction</h1>
        <p className="muted">One plan. Football and basketball picks, value picks and SportyBet booking codes.</p>
      </div>
      <Notice params={params} />

      <ol className="steps" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        <li className="step"><b>Create your account</b><p className="small muted">Email and password.</p></li>
        <li className="step"><b>Pay by USDT or bank transfer</b><p className="small muted">Then tell us the reference below.</p></li>
        <li className="step"><b>We approve you</b><p className="small muted">Your picks unlock as soon as we confirm payment.</p></li>
      </ol>

      <div className="grid grid-2">
        <div className="panel-green stack">
          <div className="eyebrow">{settings.plan_name || "Perennis bundle"}</div>
          <div className="figure" style={{ fontSize: 40, fontWeight: 700, color: "#fff" }}>
            {ngn || usdt || "Price coming soon"}
          </div>
          {ngn && usdt && <div style={{ color: "#d9e5e0" }}>or {usdt}</div>}
          <div style={{ color: "#d9e5e0" }}>Access for {days} days.</div>
          <ul style={{ margin: 0, paddingLeft: 18, color: "#d9e5e0" }}>
            <li>Daily football picks, 70% chance and up</li>
            <li>Value picks with bigger odds</li>
            <li>Prediction of the Day and other boards</li>
            <li>SportyBet booking codes</li>
            <li>Basketball picks when they launch</li>
          </ul>
        </div>

        <div className="card stack">
          {!member && (
            <>
              <h3>Start with an account</h3>
              <p className="muted">You need an account before you pay, so we can link your payment to you.</p>
              <Link href="/signup" className="btn btn-green">Create account</Link>
              <Link href="/login?next=/join" className="btn btn-outline">I already have one</Link>
            </>
          )}
          {member && isActive(member) && (
            <>
              <h3>You are a member</h3>
              <p className="muted">
                {member.role === "admin" ? "Admin account." : `Access until ${member.paid_until}.`} You can pay
                again below to extend it.
              </p>
              <Link href="/picks" className="btn btn-green">Go to today&apos;s picks</Link>
            </>
          )}
          {member && member.status === "blocked" && (
            <p className="alert alert-error">This account is blocked. Contact us.</p>
          )}
          {member && member.status !== "blocked" && priced && (
            <PaymentForm settings={settings} ngn={ngn} usdt={usdt} />
          )}
          {member && !priced && (
            <p className="alert alert-info">Payments open soon. Check back shortly.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function PaymentForm({ settings, ngn, usdt }) {
  const hasBank = Boolean(ngn && settings.account_number);
  const hasUsdt = Boolean(usdt && settings.usdt_address);
  return (
    <form action={submitPayment} className="form">
      <h3>Pay and tell us</h3>
      {hasUsdt && (
        <div className="stack" style={{ gap: 8 }}>
          <b>USDT ({settings.usdt_network})</b>
          <dl className="pay-detail" style={{ margin: 0 }}>
            <dt>Amount</dt><dd>{usdt}</dd>
            <dt>Network</dt><dd>{settings.usdt_network}</dd>
            <dt>Address</dt><dd>{settings.usdt_address}</dd>
          </dl>
          <CopyButton text={settings.usdt_address} label="Copy address" className="btn btn-outline btn-small" />
          <p className="small muted">Send on the {settings.usdt_network} network only. Other networks lose the money.</p>
        </div>
      )}
      {hasBank && (
        <div className="stack" style={{ gap: 8 }}>
          <b>Bank transfer</b>
          <dl className="pay-detail" style={{ margin: 0 }}>
            <dt>Amount</dt><dd>{ngn}</dd>
            <dt>Bank</dt><dd>{settings.bank_name}</dd>
            <dt>Account name</dt><dd>{settings.account_name}</dd>
            <dt>Account number</dt><dd>{settings.account_number}</dd>
          </dl>
          <CopyButton text={settings.account_number} label="Copy account number" className="btn btn-outline btn-small" />
        </div>
      )}
      <div className="field">
        How did you pay?
        <div className="radio-row">
          {hasBank && (
            <label><input type="radio" name="method" value="bank" defaultChecked required /> Bank transfer</label>
          )}
          {hasUsdt && (
            <label><input type="radio" name="method" value="usdt" defaultChecked={!hasBank} required /> USDT</label>
          )}
        </div>
      </div>
      <label className="field">
        Reference
        <input name="reference" required maxLength={200} placeholder="Sender's account name, or the USDT TxID" />
      </label>
      <label className="field">
        Note (optional)
        <textarea name="note" rows={2} maxLength={500} />
      </label>
      <button className="btn btn-gold" type="submit" disabled={!hasBank && !hasUsdt}>
        I have paid. Send for approval
      </button>
      {!hasBank && !hasUsdt && (
        <p className="small muted">Payment details are being set up. Check back shortly.</p>
      )}
    </form>
  );
}
