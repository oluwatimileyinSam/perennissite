import Link from "next/link";
import { redirect } from "next/navigation";
import Notice from "@/components/Notice";
import { signUp } from "@/lib/actions/auth";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Create your account" };

export default async function SignupPage({ searchParams }) {
  const params = await searchParams;
  if (await getUser()) redirect("/join");
  return (
    <div className="wrap">
      <div className="card auth-box stack">
        <h1>Create your account</h1>
        <p className="muted small">
          Step 1 of 3. After this you pay, then we approve your membership.
        </p>
        <Notice params={params} />
        <form action={signUp} className="form">
          <label className="field">
            Full name
            <input name="full_name" autoComplete="name" required maxLength={120} />
          </label>
          <label className="field">
            Email
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <label className="field">
            Phone (WhatsApp)
            <input type="tel" name="phone" autoComplete="tel" maxLength={40} placeholder="+234" />
          </label>
          <label className="field">
            Password
            <input type="password" name="password" autoComplete="new-password" minLength={8} required />
          </label>
          <label className="field">
            Confirm password
            <input type="password" name="confirm" autoComplete="new-password" minLength={8} required />
          </label>
          <label className="small" style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input type="checkbox" name="adult" required style={{ width: "auto" }} />
            I am 18 or older.
          </label>
          <button className="btn btn-green" type="submit">Create account</button>
        </form>
        <p className="small muted">
          Already a member? <Link href="/login"><u>Log in</u></Link>
        </p>
      </div>
    </div>
  );
}
