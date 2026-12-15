import Notice from "@/components/Notice";
import SubmitButton from "@/components/SubmitButton";
import { sendReset } from "@/lib/actions/auth";

export const metadata = { title: "Reset your password" };

export default async function ForgotPage({ searchParams }) {
  const params = await searchParams;
  return (
    <div className="wrap">
      <div className="card-l auth-box form-stack">
        <h1 style={{ fontSize: "3rem" }}>Reset your password</h1>
        <p className="muted">We&apos;ll email you a link to choose a new one.</p>
        <Notice params={params} />
        <form action={sendReset} className="form-stack">
          <label className="field">Email<input type="email" name="email" autoComplete="email" inputMode="email" required /></label>
          <SubmitButton pending="Sending…">Send reset link</SubmitButton>
        </form>
      </div>
    </div>
  );
}
