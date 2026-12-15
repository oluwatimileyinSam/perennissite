"use server";

import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getMember } from "@/lib/auth";
import { getSettings, money, planDays } from "@/lib/settings";
import { PLANS, planKey, planPrice } from "@/lib/plans";
import { saveProof } from "@/lib/storage";
import { sendMail, siteUrl } from "@/lib/mail";

export async function submitPayment(formData) {
  const member = await getMember();
  const plan = planKey(String(formData.get("plan") || ""));
  const back = (message) => redirect(`/pay?${new URLSearchParams({ plan, error: message })}`);
  if (!member) redirect(`/login?next=${encodeURIComponent(`/pay?plan=${plan}`)}`);
  if (member.status === "blocked") back("This account can't make payments. Contact us on Telegram.");

  const method = formData.get("method") === "bank" ? "bank" : "usdt";
  const reference = String(formData.get("reference") || "").trim().slice(0, 200);
  const settings = await getSettings();
  const currency = method === "usdt" ? "USDT" : "NGN";
  const amount = planPrice(settings, plan, currency);
  if (!amount) back("Payments for this plan open soon.");

  if (method === "usdt" && !/^[A-Za-z0-9]{10,120}$/.test(reference)) {
    back("Paste the transaction ID (TxID) exactly as your wallet shows it. Letters and numbers only.");
  }
  if (method === "bank" && reference.length < 3) back("Enter the name on the account you paid from.");

  const open = await query(
    "select count(*)::int as n from public.payments where user_id = $1 and status = 'submitted'",
    [member.user_id]
  );
  if (open[0].n >= 3) back("You already have payments waiting for approval. We'll check them shortly.");

  let proofPath = null;
  if (method === "bank") {
    const saved = await saveProof(member.user_id, formData.get("proof"));
    if (saved.error) back(saved.error);
    proofPath = saved.path;
  }

  await query(
    `insert into public.payments (user_id, plan, method, amount, currency, reference, proof_path, days)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [member.user_id, plan, method, amount, currency, reference, proofPath, planDays(settings)]
  );

  // Tell the admin straight away, so payments don't wait in the queue.
  await sendMail({
    to: process.env.ADMIN_EMAIL,
    subject: `New payment to approve: ${PLANS[plan].short}, ${money(amount, currency)}`,
    lines: [
      `${member.full_name || member.email} (${member.email}) sent a ${method === "usdt" ? "USDT" : "bank transfer"} payment for the ${PLANS[plan].short} plan.`,
      `Amount: ${money(amount, currency)}. Reference: ${reference}.`,
      `Approve or reject it here: ${siteUrl()}/admin`,
    ],
  });

  redirect(`/account?${new URLSearchParams({
    notice: "Payment sent for approval. Your picks open as soon as we confirm it.",
  })}`);
}
