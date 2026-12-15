import Link from "next/link";
import { redirect } from "next/navigation";
import Notice from "@/components/Notice";
import SubmitButton from "@/components/SubmitButton";
import { logIn } from "@/lib/actions/auth";
import { getUser, safeNext } from "@/lib/auth";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const next = safeNext(params?.next);
  if (await getUser()) redirect(next);
  return (
    <div className="wrap">
      <div className="card-l auth-box form-stack">
        <h1 style={{ fontSize: "3rem" }}>Log in</h1>
        <Notice params={params} />
        <form action={logIn} className="form-stack">
          <input type="hidden" name="next" value={next} />
          <label className="field">Email<input type="email" name="email" autoComplete="email" inputMode="email" required /></label>
          <label className="field">Password<input type="password" name="password" autoComplete="current-password" required /></label>
          <SubmitButton pending="Logging in…">Log in</SubmitButton>
        </form>
        <p><Link href="/forgot">Forgot your password?</Link></p>
        <p className="muted">New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}><strong>Create an account</strong></Link></p>
      </div>
    </div>
  );
}
