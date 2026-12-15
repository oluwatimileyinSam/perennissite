import "server-only";
import { createClient } from "@supabase/supabase-js";

// Private bucket for proof-of-payment files. The service role key stays on
// the server: it is never sent to the browser.
export const PROOF_BUCKET = "payment-proofs";
export const MAX_PROOF_BYTES = 5 * 1024 * 1024;

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Check the file's first bytes, not just its name or the browser's word.
export function sniffType(bytes) {
  const b = bytes;
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { type: "image/png", ext: "png" };
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return { type: "application/pdf", ext: "pdf" };
  return null;
}

export async function saveProof(userId, file) {
  if (!file || typeof file.arrayBuffer !== "function" || file.size === 0) {
    return { error: "Choose a screenshot or PDF of your receipt." };
  }
  if (file.size > MAX_PROOF_BYTES) return { error: "That file is over 5 MB. Send a smaller screenshot." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffType(bytes);
  if (!kind) return { error: "Use a JPG, PNG or PDF file." };
  const path = `${userId}/${Date.now()}-${crypto.randomUUID()}.${kind.ext}`;
  const { error } = await admin().storage.from(PROOF_BUCKET).upload(path, bytes, {
    contentType: kind.type,
    upsert: false,
  });
  if (error) return { error: "The upload failed. Try again in a minute." };
  return { path };
}

// A short-lived link for the admin to view a proof.
export async function proofLink(path) {
  if (!path) return null;
  try {
    const { data } = await admin().storage.from(PROOF_BUCKET).createSignedUrl(path, 600);
    return data?.signedUrl || null;
  } catch {
    return null;
  }
}
