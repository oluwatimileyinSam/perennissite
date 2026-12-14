"use server";

import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getMember } from "@/lib/auth";
import { getSettings, planDays } from "@/lib/settings";

function fail(message) {
  redirect(`/join?${new URLSearchParams({ error: message })}`);
}

export async function submitPayment(formData) {
  const member = await getMember();
  if (!member) redirect("/login?next=/join");
  if (member.status === "blocked") fail("This account cannot pay right now. Contact us.");

  const method = formData.get("method") === "usdt" ? "usdt" : "bank";
  const reference = String(formData.get("reference") || "").trim().slice(0, 200);
  const note = String(formData.get("note") || "").trim().slice(0, 500);
  if (reference.length < 4) {
    fail(method === "usdt"
      ? "Paste the transaction hash (TxID) of your USDT transfer."
      : "Enter the name on the account you paid from, or the transfer reference.");
  }

  const settings = await getSettings();
  const amount = method === "usdt" ? settings.price_usdt : settings.price_ngn;
  if (!amount) fail("Payments open soon. The price has not been set yet.");

  const open = await query(
    `select count(*)::int as n from public.payments
      where user_id = $1 and status = 'submitted'`,
    [member.user_id]
  );
  if (open[0].n >= 3) fail("You already have payments waiting for approval.");

  await query(
    `insert into public.payments (user_id, method, amount, currency, reference, note, days)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [
      member.user_id,
      method,
      amount,
      method === "usdt" ? "USDT" : "NGN",
      reference,
      note,
      planDays(settings),
    ]
  );
  redirect(`/account?${new URLSearchParams({
    notice: "Payment sent for approval. You will get access as soon as we confirm it.",
  })}`);
}
