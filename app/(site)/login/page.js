import Link from "next/link";
import { redirect } from "next/navigation";
import Notice from "@/components/Notice";
import { logIn } from "@/lib/actions/auth";
import { getUser, safeNext } from "@/lib/auth";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const next = safeNext(params?.next);
  if (await getUser()) redirect(next);
  return (
    <div className="wrap">
      <div className="card auth-box stack">
        <h1>Log in</h1>
        <Notice params={params} />
        <form action={logIn} className="form">
          <input type="hidden" name="next" value={next} />
          <label className="field">
            Email
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <label className="field">
            Password
            <input type="password" name="password" autoComplete="current-password" required />
          </label>
          <button className="btn btn-green" type="submit">Log in</button>
        </form>
        <p className="small muted">
          <Link href="/forgot"><u>Forgot your password?</u></Link>
          <br />
          New here? <Link href="/signup"><u>Create an account</u></Link>
        </p>
      </div>
    </div>
  );
}
