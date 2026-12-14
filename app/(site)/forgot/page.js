import Notice from "@/components/Notice";
import { sendReset } from "@/lib/actions/auth";

export const metadata = { title: "Reset your password" };

export default async function ForgotPage({ searchParams }) {
  const params = await searchParams;
  return (
    <div className="wrap">
      <div className="card auth-box stack">
        <h1>Reset your password</h1>
        <Notice params={params} />
        <form action={sendReset} className="form">
          <label className="field">
            Email
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <button className="btn btn-green" type="submit">Send reset link</button>
        </form>
      </div>
    </div>
  );
}
