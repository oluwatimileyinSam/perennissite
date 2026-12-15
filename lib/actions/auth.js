"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { query } from "@/lib/db";
import { safeNext } from "@/lib/auth";

const MAX_FAILED = 5;          // failed logins per email or per address
const LOCK_MINUTES = 15;       // within this window
const MAX_RESETS = 3;          // reset emails per email per hour

function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

function back(path, message, extra = {}) {
  redirect(`${path}?${new URLSearchParams({ error: message, ...extra })}`);
}

function text(formData, name, max = 200) {
  return String(formData.get(name) || "").trim().slice(0, max);
}

async function clientAddress() {
  const h = await headers();
  return (h.get("x-forwarded-for") || "").split(",")[0].trim().slice(0, 64) || "unknown";
}

async function recentAttempts(kind, email, address, minutes) {
  const rows = await query(
    `select count(*) filter (where email = $2)::int as by_email,
            count(*) filter (where address = $3)::int as by_address
       from public.auth_attempts
      where kind = $1 and at > now() - ($4 || ' minutes')::interval`,
    [kind, email, address, String(minutes)]
  ).catch(() => [{ by_email: 0, by_address: 0 }]);
  return rows[0];
}

async function noteAttempt(kind, email, address) {
  await query("insert into public.auth_attempts (kind, email, address) values ($1, $2, $3)", [kind, email, address]).catch(() => {});
}

export async function signUp(formData) {
  const fullName = text(formData, "full_name", 120);
  const email = text(formData, "email", 200).toLowerCase();
  const phone = text(formData, "phone", 40);
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  const next = safeNext(formData.get("next"), "/plans");
  // Only the next page goes in the address, never personal details.
  const keep = { next };

  if (!fullName || !email || !password) back("/signup", "Fill in your name, email and password.", keep);
  if (password.length < 8) back("/signup", "Use a password of at least 8 characters.", keep);
  if (password !== confirm) back("/signup", "The two passwords don't match.", keep);
  if (formData.get("adult") !== "on") back("/signup", "You must be 18 or older to join.", keep);

  const address = await clientAddress();
  const tries = await recentAttempts("signup", email, address, 60);
  if (tries.by_address >= 10) back("/signup", "Too many sign-ups from this connection. Try again in an hour.", keep);
  await noteAttempt("signup", email, address);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}`,
      data: { full_name: fullName, phone },
    },
  });
  if (error) back("/signup", error.message, keep);

  const user = data?.user;
  if (user && user.identities?.length) {
    await query(
      `insert into public.members (user_id, email, full_name, phone)
       values ($1, $2, $3, $4) on conflict (user_id) do nothing`,
      [user.id, email, fullName, phone]
    );
  }
  if (data?.session) redirect(next);
  redirect(`/login?${new URLSearchParams({ next, notice: "Check your email and tap the link to confirm your account. Then log in." })}`);
}

export async function logIn(formData) {
  const email = text(formData, "email", 200).toLowerCase();
  const password = String(formData.get("password") || "");
  const next = safeNext(formData.get("next"));
  const address = await clientAddress();

  const tries = await recentAttempts("login_failed", email, address, LOCK_MINUTES);
  if (tries.by_email >= MAX_FAILED || tries.by_address >= MAX_FAILED * 4) {
    back("/login", `Too many wrong passwords. Wait ${LOCK_MINUTES} minutes, or reset your password.`, { next });
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/confirm/i.test(error.message)) back("/login", "Confirm your email first. Check your inbox for the link.", { next });
    await noteAttempt("login_failed", email, address);
    const left = MAX_FAILED - tries.by_email - 1;
    back("/login", left > 0
      ? `Wrong email or password. ${left} ${left === 1 ? "try" : "tries"} left before a ${LOCK_MINUTES} minute wait.`
      : `Too many wrong passwords. Wait ${LOCK_MINUTES} minutes, or reset your password.`, { next });
  }
  await query("delete from public.auth_attempts where kind = 'login_failed' and email = $1", [email]).catch(() => {});
  redirect(next);
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function sendReset(formData) {
  const email = text(formData, "email", 200).toLowerCase();
  if (!email) back("/forgot", "Enter your email.");
  const address = await clientAddress();
  const tries = await recentAttempts("reset", email, address, 60);
  const sent = `/forgot?${new URLSearchParams({ notice: "If that email has an account, a reset link is on its way. Open it in this browser." })}`;
  if (tries.by_email >= MAX_RESETS || tries.by_address >= MAX_RESETS * 3) redirect(sent);
  await noteAttempt("reset", email, address);
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/auth/confirm?next=/reset` });
  redirect(sent);
}

export async function setNewPassword(formData) {
  const from = formData.get("from") === "account" ? "/account" : "/reset";
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  if (password.length < 8) back(from, "Use a password of at least 8 characters.");
  if (password !== confirm) back(from, "The two passwords don't match.");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) back(from, from === "/reset" ? "This reset link has expired. Ask for a new one." : "That didn't work. Log out and use Forgot password.");
  redirect(`/account?${new URLSearchParams({ notice: "Password changed." })}`);
}
