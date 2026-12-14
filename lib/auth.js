import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { query } from "@/lib/db";
import { lagosToday } from "@/lib/dates";

// The signed-in Supabase user, checked with Supabase (not just the cookie).
export async function getUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data?.user ?? null;
}

// The member row for the signed-in user. Creates it if missing, and marks
// a membership expired once paid_until has passed.
export async function getMember() {
  const user = await getUser();
  if (!user) return null;
  let rows = await query("select * from public.members where user_id = $1", [user.id]);
  if (!rows.length) {
    rows = await query(
      `insert into public.members (user_id, email, full_name, phone)
       values ($1, $2, $3, $4)
       on conflict (user_id) do update set email = excluded.email
       returning *`,
      [
        user.id,
        user.email ?? "",
        String(user.user_metadata?.full_name ?? "").slice(0, 120),
        String(user.user_metadata?.phone ?? "").slice(0, 40),
      ]
    );
  }
  const member = rows[0];
  if (
    member.status === "active" &&
    member.role !== "admin" &&
    member.paid_until &&
    toDateString(member.paid_until) < lagosToday()
  ) {
    await query(
      "update public.members set status = 'expired' where user_id = $1 and status = 'active'",
      [member.user_id]
    );
    member.status = "expired";
  }
  return member;
}

export function isActive(member) {
  return Boolean(member && (member.role === "admin" || member.status === "active"));
}

export async function requireUser(next = "/") {
  const member = await getMember();
  if (!member) redirect(`/login?next=${encodeURIComponent(next)}`);
  return member;
}

export async function requireActive(next = "/picks") {
  const member = await requireUser(next);
  if (!isActive(member)) redirect("/join");
  return member;
}

export async function requireAdmin() {
  const member = await requireUser("/admin");
  if (member.role !== "admin") redirect("/");
  return member;
}

export function toDateString(value) {
  if (!value) return "";
  if (value instanceof Date) {
    // pg returns DATE columns as local-midnight Date objects.
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10);
}

// Only allow redirects to our own pages.
export function safeNext(value, fallback = "/picks") {
  const next = String(value || "");
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")
    ? next
    : fallback;
}
