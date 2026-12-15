import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";

// Email links (confirm account, reset password) land here.
// Works with both Supabase link styles: ?token_hash=&type= and ?code=.
export async function GET(request) {
  const url = new URL(request.url);
  const base = process.env.SITE_URL || url.origin;
  const next = safeNext(url.searchParams.get("next"), "/plans");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const code = url.searchParams.get("code");
  const supabase = await createClient();

  let ok = false;
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    ok = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  if (ok) return NextResponse.redirect(new URL(next, base));
  const failed = new URL("/login", base);
  failed.searchParams.set(
    "error",
    "That link has expired or was already used. Log in, or ask for a new link."
  );
  return NextResponse.redirect(failed);
}
