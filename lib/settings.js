import "server-only";
import { query } from "@/lib/db";

export const SETTING_KEYS = [
  "plan_name",
  "plan_days",
  "price_ngn",
  "price_usdt",
  "usdt_network",
  "usdt_address",
  "bank_name",
  "account_name",
  "account_number",
];

export async function getSettings() {
  const rows = await query("select key, value from public.site_settings");
  const settings = Object.fromEntries(SETTING_KEYS.map((key) => [key, ""]));
  for (const row of rows) settings[row.key] = row.value ?? "";
  return settings;
}

export function planDays(settings) {
  const days = parseInt(settings.plan_days, 10);
  return Number.isFinite(days) && days > 0 ? days : 30;
}

export function money(value, currency) {
  const number = Number(value);
  if (!value || !Number.isFinite(number)) return null;
  if (currency === "NGN") {
    return `₦${number.toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;
  }
  return `${number.toLocaleString("en-US", { maximumFractionDigits: 2 })} USDT`;
}
