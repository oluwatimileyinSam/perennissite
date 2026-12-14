import Notice from "@/components/Notice";
import { setNewPassword } from "@/lib/actions/auth";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Choose a new password" };

export default async function ResetPage({ searchParams }) {
  const params = await searchParams;
  await requireUser("/reset");
  return (
    <div className="wrap">
      <div className="card auth-box stack">
        <h1>Choose a new password</h1>
        <Notice params={params} />
        <form action={setNewPassword} className="form">
          <label className="field">
            New password
            <input type="password" name="password" autoComplete="new-password" minLength={8} required />
          </label>
          <label className="field">
            Confirm password
            <input type="password" name="confirm" autoComplete="new-password" minLength={8} required />
          </label>
          <button className="btn btn-green" type="submit">Save password</button>
        </form>
      </div>
    </div>
  );
}
