import Link from "next/link";
import { redirect } from "next/navigation";
import Notice from "@/components/Notice";
import SubmitButton from "@/components/SubmitButton";
import { signUp } from "@/lib/actions/auth";
import { getUser, safeNext } from "@/lib/auth";

export const metadata = { title: "Create your account" };

export default async function SignupPage({ searchParams }) {
  const params = await searchParams;
  const next = safeNext(params?.next, "/plans");
  if (await getUser()) redirect(next);
  return (
    <div className="wrap">
      <div className="card-l auth-box form-stack">
        <h1 style={{ fontSize: "3rem" }}>Create your account</h1>
        <p className="muted">Step 1 of 3. Next you choose a plan and pay, then we confirm it.</p>
        <Notice params={params} />
        <form action={signUp} className="form-stack">
          <input type="hidden" name="next" value={next} />
          <label className="field">Full name<input name="full_name" autoComplete="name" required maxLength={120} /></label>
          <label className="field">Email<input type="email" name="email" autoComplete="email" inputMode="email" required /></label>
          <label className="field">Phone number<input type="tel" name="phone" autoComplete="tel" inputMode="tel" maxLength={40} placeholder="+234" /><span className="hint">Optional. Only used if we need to reach you about a payment.</span></label>
          <label className="field">Password<input type="password" name="password" autoComplete="new-password" minLength={8} required /><span className="hint">At least 8 characters.</span></label>
          <label className="field">Confirm password<input type="password" name="confirm" autoComplete="new-password" minLength={8} required /></label>
          <label className="check"><input type="checkbox" name="adult" required />I am 18 or older and accept the <Link href="/terms">Terms</Link>.</label>
          <SubmitButton pending="Creating account…">Create account</SubmitButton>
        </form>
        <p className="muted">Already a member? <Link href={`/login?next=${encodeURIComponent(next)}`}><strong>Log in</strong></Link></p>
      </div>
    </div>
  );
}
