import Notice from "@/components/Notice";
import SubmitButton from "@/components/SubmitButton";
import { setNewPassword } from "@/lib/actions/auth";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Choose a new password" };

export default async function ResetPage({ searchParams }) {
  const params = await searchParams;
  await requireUser("/reset");
  return (
    <div className="wrap">
      <div className="card-l auth-box form-stack">
        <h1 style={{ fontSize: "3rem" }}>Choose a new password</h1>
        <Notice params={params} />
        <form action={setNewPassword} className="form-stack">
          <label className="field">New password<input type="password" name="password" autoComplete="new-password" minLength={8} required /></label>
          <label className="field">Confirm new password<input type="password" name="confirm" autoComplete="new-password" minLength={8} required /></label>
          <SubmitButton pending="Saving…">Save new password</SubmitButton>
        </form>
      </div>
    </div>
  );
}
