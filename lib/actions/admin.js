"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { query, transaction } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { lagosToday, shiftDate } from "@/lib/dates";
import { SETTING_KEYS, getSettings, planDays } from "@/lib/settings";
import { PLANS, planKey } from "@/lib/plans";
import { sendMail, siteUrl } from "@/lib/mail";

function done(message, tab = "payments", isError = false) {
  revalidatePath("/admin");
  redirect(`/admin?${new URLSearchParams({ tab, [isError ? "error" : "notice"]: message })}`);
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

// Approve: set the paid plan and add its days from today or from the
// current end date, whichever is later.
export async function approvePayment(formData) {
  const admin = await requireAdmin();
  const paymentId = id(formData, "payment_id");
  const settings = await getSettings();
  const today = lagosToday();
  const result = await transaction(async (client) => {
    const { rows } = await client.query("select * from public.payments where id = $1 for update", [paymentId]);
    const payment = rows[0];
    if (!payment || payment.status !== "submitted") return { message: "That payment was already handled." };
    const days = payment.days || planDays(settings);
    const { rows: updated } = await client.query(
      `update public.members
          set status = 'active', plan = $4,
              paid_until = greatest(coalesce(paid_until, $2::date), $2::date) + $3::int
        where user_id = $1
        returning email, paid_until`,
      [payment.user_id, today, days, planKey(payment.plan)]
    );
    await client.query(
      "update public.payments set status = 'approved', reviewed_at = now(), reviewed_by = $2 where id = $1",
      [paymentId, admin.user_id]
    );
    return { message: `Approved. ${days} days added.`, member: updated[0], plan: planKey(payment.plan) };
  });
  if (result.member) {
    await sendMail({
      to: result.member.email,
      subject: "Your Perennis Prediction picks are open",
      lines: [
        `We confirmed your payment. Your ${PLANS[result.plan].short} plan runs until ${result.member.paid_until}.`,
        `See today's picks: ${siteUrl()}/picks`,
        "18+ only. Bet only what you can afford to lose.",
      ],
    });
  }
  done(result.message);
}

export async function rejectPayment(formData) {
  const admin = await requireAdmin();
  const paymentId = id(formData, "payment_id");
  const rows = await query(
    `update public.payments p set status = 'rejected', reviewed_at = now(), reviewed_by = $2
      from public.members m
      where p.id = $1 and p.status = 'submitted' and m.user_id = p.user_id
      returning m.email`,
    [paymentId, admin.user_id]
  );
  if (rows[0]) {
    await sendMail({
      to: rows[0].email,
      subject: "We couldn't confirm your payment",
      lines: [
        "We couldn't match your payment to a transfer we received, so your plan hasn't started.",
        "Check the amount and reference, or message us on Telegram and we'll sort it out.",
        `Your account: ${siteUrl()}/account`,
      ],
    });
  }
  done("Payment rejected.");
}

export async function extendMember(formData) {
  await requireAdmin();
  const userId = uuid(formData, "user_id");
  const days = parseInt(String(formData.get("days") || ""), 10);
  if (!Number.isFinite(days) || days < 1 || days > 400) done("Enter 1 to 400 days.", "members", true);
  const plan = planKey(String(formData.get("plan") || ""));
  await query(
    `update public.members
        set status = 'active', plan = $4,
            paid_until = greatest(coalesce(paid_until, $2::date), $2::date) + $3::int
      where user_id = $1 and role <> 'admin'`,
    [userId, lagosToday(), days, plan]
  );
  done(`Added ${days} days.`, "members");
}

export async function cancelMember(formData) {
  await requireAdmin();
  const userId = uuid(formData, "user_id");
  await query(
    `update public.members set status = 'expired', paid_until = $2::date
      where user_id = $1 and role <> 'admin'`,
    [userId, shiftDate(lagosToday(), -1)]
  );
  done("Plan cancelled. Access ended today.", "members");
}

export async function setBlocked(formData) {
  await requireAdmin();
  const userId = uuid(formData, "user_id");
  const block = formData.get("block") === "1";
  await query(
    `update public.members set status = $2 where user_id = $1 and role <> 'admin'`,
    [userId, block ? "blocked" : "expired"]
  );
  done(block ? "Member blocked." : "Member unblocked.", "members");
}

export async function saveSettings(formData) {
  await requireAdmin();
  for (const key of SETTING_KEYS) {
    const value = String(formData.get(key) ?? "").trim().slice(0, 300);
    if (key.startsWith("price_") && value && !/^\d+(\.\d{1,2})?$/.test(value)) {
      done("Prices must be numbers only, like 15000 or 10.", "settings", true);
    }
    if (key === "plan_days" && !/^\d{1,3}$/.test(value)) done("Days per payment must be a whole number.", "settings", true);
    if (key === "results_start_date" && value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) done("Pick a valid launch date.", "settings", true);
    if (key === "telegram_url" && value && !/^(@?[A-Za-z0-9_]{4,32}|https:\/\/t\.me\/[A-Za-z0-9_+/-]{3,64})$/.test(value)) {
      done("Telegram must be a username like @perennis or a t.me link.", "settings", true);
    }
    await query(
      `insert into public.site_settings (key, value) values ($1, $2)
       on conflict (key) do update set value = excluded.value`,
      [key, value]
    );
  }
  revalidatePath("/", "layout");
  done("Settings saved.", "settings");
}
