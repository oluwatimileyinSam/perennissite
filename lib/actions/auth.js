"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { query } from "@/lib/db";
import { safeNext } from "@/lib/auth";

function siteUrl() {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

function back(path, message, extra = {}) {
  const params = new URLSearchParams({ error: message, ...extra });
  redirect(`${path}?${params.toString()}`);
}

function text(formData, name, max = 200) {
  return String(formData.get(name) || "").trim().slice(0, max);
}

export async function signUp(formData) {
  const fullName = text(formData, "full_name", 120);
  const email = text(formData, "email", 200).toLowerCase();
  const phone = text(formData, "phone", 40);
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  const adult = formData.get("adult") === "on";

  if (!fullName || !email || !password) back("/signup", "Fill in your name, email and password.");
  if (password.length < 8) back("/signup", "Use a password of at least 8 characters.");
  if (password !== confirm) back("/signup", "The two passwords do not match.");
  if (!adult) back("/signup", "You must be 18 or older to join.");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=/join`,
      data: { full_name: fullName, phone },
    },
  });
  if (error) back("/signup", error.message);

  const user = data?.user;
  // An email already in use comes back with no identities: do not add a row.
  if (user && user.identities?.length) {
    await query(
      `insert into public.members (user_id, email, full_name, phone)
       values ($1, $2, $3, $4)
       on conflict (user_id) do nothing`,
      [user.id, email, fullName, phone]
    );
  }
  if (data?.session) redirect("/join");
  redirect(`/login?${new URLSearchParams({ notice: "Check your email and click the link to confirm your account." })}`);
}

export async function logIn(formData) {
  const email = text(formData, "email", 200).toLowerCase();
  const password = String(formData.get("password") || "");
  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const message = /confirm/i.test(error.message)
      ? "Confirm your email first. Check your inbox for the link."
      : "Wrong email or password.";
    back("/login", message, { next });
  }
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
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/reset`,
  });
  // Same message whether or not the email has an account.
  redirect(`/forgot?${new URLSearchParams({ notice: "If that email has an account, a reset link is on its way." })}`);
}

export async function setNewPassword(formData) {
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  if (password.length < 8) back("/reset", "Use a password of at least 8 characters.");
  if (password !== confirm) back("/reset", "The two passwords do not match.");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) back("/reset", "This reset link has expired. Ask for a new one.");
  redirect(`/account?${new URLSearchParams({ notice: "Password changed." })}`);
}
