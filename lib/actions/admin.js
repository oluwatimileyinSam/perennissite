"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, transaction } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { lagosToday } from "@/lib/dates";
import { SETTING_KEYS, getSettings, planDays } from "@/lib/settings";

function done(message, tab = "payments") {
  revalidatePath("/admin");
  redirect(`/admin?${new URLSearchParams({ tab, notice: message })}`);
}

function id(formData, name) {
  const value = parseInt(String(formData.get(name) || ""), 10);
  if (!Number.isFinite(value)) throw new Error("Bad id");
  return value;
}

function uuid(formData, name) {
  const value = String(formData.get(name) || "");
  if (!/^[0-9a-f-]{36}$/i.test(value)) throw new Error("Bad user id");
  return value;
}

// Approve a payment: extend the member from today or from their current
// end date, whichever is later.
export async function approvePayment(formData) {
  const admin = await requireAdmin();
  const paymentId = id(formData, "payment_id");
  const settings = await getSettings();
  const today = lagosToday();
  const result = await transaction(async (client) => {
    const { rows } = await client.query(
      "select * from public.payments where id = $1 for update",
      [paymentId]
    );
    const payment = rows[0];
    if (!payment || payment.status !== "submitted") return "That payment was already handled.";
    const days = payment.days || planDays(settings);
    await client.query(
      `update public.members
          set status = 'active',
              paid_until = greatest(coalesce(paid_until, $2::date), $2::date) + $3::int
        where user_id = $1`,
      [payment.user_id, today, days]
    );
    await client.query(
      `update public.payments set status = 'approved', reviewed_at = now(), reviewed_by = $2
        where id = $1`,
      [paymentId, admin.user_id]
    );
    return `Approved. Access added for ${days} days.`;
  });
  done(result);
}

export async function rejectPayment(formData) {
  const admin = await requireAdmin();
  const paymentId = id(formData, "payment_id");
  await query(
    `update public.payments set status = 'rejected', reviewed_at = now(), reviewed_by = $2
      where id = $1 and status = 'submitted'`,
    [paymentId, admin.user_id]
  );
  done("Payment rejected.");
}

export async function setMemberStatus(formData) {
  const admin = await requireAdmin();
  const userId = uuid(formData, "user_id");
  const status = String(formData.get("status") || "");
  if (!["active", "expired", "blocked", "pending"].includes(status)) throw new Error("Bad status");
  if (userId === admin.user_id) done("You cannot change your own account here.", "members");
  await query("update public.members set status = $2 where user_id = $1 and role <> 'admin'", [userId, status]);
  done("Member updated.", "members");
}

export async function extendMember(formData) {
  await requireAdmin();
  const userId = uuid(formData, "user_id");
  const days = parseInt(String(formData.get("days") || ""), 10);
  if (!Number.isFinite(days) || days < 1 || days > 400) done("Enter 1 to 400 days.", "members");
  await query(
    `update public.members
        set status = 'active',
            paid_until = greatest(coalesce(paid_until, $2::date), $2::date) + $3::int
      where user_id = $1`,
    [userId, lagosToday(), days]
  );
  done(`Added ${days} days.`, "members");
}

export async function saveSettings(formData) {
  await requireAdmin();
  for (const key of SETTING_KEYS) {
    const value = String(formData.get(key) ?? "").trim().slice(0, 300);
    if ((key === "price_ngn" || key === "price_usdt") && value && !/^\d+(\.\d{1,2})?$/.test(value)) {
      done(`${key === "price_ngn" ? "Naira" : "USDT"} price must be a number, like 15000.`, "settings");
    }
    if (key === "plan_days" && !/^\d{1,3}$/.test(value)) done("Plan days must be a whole number.", "settings");
    await query(
      `insert into public.site_settings (key, value) values ($1, $2)
       on conflict (key) do update set value = excluded.value`,
      [key, value]
    );
  }
  revalidatePath("/", "layout");
  done("Settings saved.", "settings");
}
