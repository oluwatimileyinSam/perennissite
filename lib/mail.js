import "server-only";

// Notification emails through Resend. If RESEND_API_KEY or MAIL_FROM is not
// set, nothing is sent and the site carries on as normal.
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export async function sendMail({ to, subject, lines }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key || !from || !to) return false;
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;color:#0E1B2E;line-height:1.5">${lines
    .map((line) => `<p>${esc(line)}</p>`)
    .join("")}<p style="color:#4A5568;font-size:14px">Perennis Prediction, a product of Perennis Fons Holdings Limited.</p></div>`;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, html }),
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export function siteUrl() {
  return (process.env.SITE_URL || "https://predict.perennisfons.com").replace(/\/$/, "");
}
