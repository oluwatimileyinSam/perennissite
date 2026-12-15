import Link from "next/link";
import CopyButton from "@/components/CopyButton";
import Notice from "@/components/Notice";
import SubmitButton from "@/components/SubmitButton";
import { requireUser } from "@/lib/auth";
import { getSettings, money } from "@/lib/settings";
import { PLANS, planKey, planPrice } from "@/lib/plans";
import { submitPayment } from "@/lib/actions/member";

export const metadata = { title: "Pay" };
export const dynamic = "force-dynamic";

export default async function PayPage({ searchParams }) {
  const params = await searchParams;
  const plan = planKey(params?.plan);
  const member = await requireUser(`/pay?plan=${plan}`);
  const settings = await getSettings();
  const usdt = money(planPrice(settings, plan, "USDT"), "USDT");
  const ngn = money(planPrice(settings, plan, "NGN"), "NGN");
  const hasUsdt = Boolean(usdt && settings.usdt_address);
  const hasBank = Boolean(ngn && settings.account_number);
  const method = params?.method === "bank" && hasBank ? "bank" : hasUsdt ? "usdt" : hasBank ? "bank" : null;

  if (member.status === "blocked") {
    return (
      <div className="wrap page-top">
        <p className="alert alert-error">This account can&apos;t make payments. Contact us on Telegram.</p>
      </div>
    );
  }

  return (
    <div className="wrap page-top stack-l">
      <div className="row-between">
        <div className="stack" style={{ gap: 8 }}>
          <Link href="/plans" className="small">Back to plans</Link>
          <h1 style={{ fontSize: "clamp(2.5rem, 5vw, 3.5rem)" }}>Pay for {PLANS[plan].short.toLowerCase()}</h1>
        </div>
        {hasUsdt && hasBank && (
          <nav aria-label="How to pay" className="segmented segmented-light">
            <Link href={`/pay?plan=${plan}&method=usdt`} aria-current={method === "usdt" ? "page" : undefined}>USDT</Link>
            <Link href={`/pay?plan=${plan}&method=bank`} aria-current={method === "bank" ? "page" : undefined}>Bank transfer</Link>
          </nav>
        )}
      </div>
      <Notice params={params} />

      {!method ? (
        <p className="alert alert-info">Payments for this plan open soon. Check back shortly.</p>
      ) : (
        <div className="split" style={{ gap: 16 }}>
          <form action={submitPayment} className="card-l form-stack">
            <input type="hidden" name="plan" value={plan} />
            <input type="hidden" name="method" value={method} />
            {method === "usdt" ? (
              <>
                <div className="stack" style={{ gap: 6 }}>
                  <p className="small muted">Send exactly</p>
                  <p className="big" style={{ fontSize: "3rem" }}>{usdt}</p>
                </div>
                <div className="stack" style={{ background: "var(--bg)", borderRadius: 8, padding: 20, gap: 12 }}>
                  <p className="small muted">To this {settings.usdt_network} address</p>
                  <p className="num" style={{ fontWeight: 600, fontSize: "1.125rem", wordBreak: "break-all" }}>{settings.usdt_address}</p>
                  <div><CopyButton text={settings.usdt_address} label="Copy address" /></div>
                </div>
                <p className="alert alert-error">
                  Send on <strong>{settings.usdt_network} only</strong>. Money sent on any other network can&apos;t be recovered.
                </p>
                <label className="field">
                  Transaction ID (TxID)
                  <input name="reference" required minLength={10} maxLength={120} autoComplete="off" spellCheck="false" placeholder="Paste it from your wallet" />
                  <span className="hint">You&apos;ll find it in your wallet&apos;s transaction history.</span>
                </label>
              </>
            ) : (
              <>
                <div className="stack" style={{ gap: 6 }}>
                  <p className="small muted">Transfer exactly</p>
                  <p className="big" style={{ fontSize: "3rem" }}>{ngn}</p>
                </div>
                <dl className="dl num">
                  <dt>Bank</dt><dd>{settings.bank_name}</dd>
                  <dt>Account name</dt><dd>{settings.account_name}</dd>
                  <dt>Account number</dt><dd>{settings.account_number}</dd>
                </dl>
                <div><CopyButton text={settings.account_number} label="Copy account number" /></div>
                <label className="field">
                  Proof of payment
                  <span className="upload">
                    <span style={{ fontWeight: 600 }}>A screenshot or PDF of your transfer receipt</span>
                    <span className="hint">JPG, PNG or PDF, up to 5 MB</span>
                    <input type="file" name="proof" required accept="image/jpeg,image/png,application/pdf" style={{ minHeight: 44 }} />
                  </span>
                </label>
                <label className="field">
                  Name on the account you paid from
                  <input name="reference" required minLength={3} maxLength={120} autoComplete="name" />
                </label>
              </>
            )}
            <SubmitButton className="btn btn-accent" pending="Sending…">Send payment for approval</SubmitButton>
          </form>
          <aside className="card stack">
            <h3>What happens next</h3>
            <p className="muted">
              We check every payment by hand. Your account page shows &ldquo;Waiting for approval&rdquo; until we
              confirm, then your {PLANS[plan].short.toLowerCase()} picks open straight away.
            </p>
            <p className="muted">Paid the wrong amount or on the wrong network? Message us on Telegram before you pay again.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
