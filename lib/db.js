import "server-only";
import pg from "pg";

const { Pool, types } = pg;
// Return DATE columns as plain "YYYY-MM-DD" text, not Date objects.
types.setTypeParser(1082, (value) => value);

// One pool per server process, reused across requests and hot reloads.
const globalForPool = globalThis;

// Fix common paste mistakes: spaces or line breaks, quotes around the
// value, or the name pasted in front ("DATABASE_URL=...").
export function cleanDatabaseUrl(raw) {
  let value = String(raw || "").trim();
  value = value.replace(/^DATABASE_URL\s*=\s*/i, "").trim();
  value = value.replace(/^["'`]+|["'`]+$/g, "").trim();
  value = value.replace(/\s+/g, "");
  return value;
}

// Explains what is wrong with the address without showing the password.
export function describeDatabaseUrl(value) {
  const problems = [];
  if (!value) return ["DATABASE_URL is empty."];
  if (!/^postgres(ql)?:\/\//.test(value)) {
    problems.push(`It should start with postgresql:// but starts with "${value.slice(0, 12)}".`);
  }
  const afterScheme = value.replace(/^postgres(ql)?:\/\//, "");
  const atCount = (afterScheme.match(/@/g) || []).length;
  if (atCount !== 1) problems.push(`It should have exactly one @ but has ${atCount}.`);
  if (/[[\]]/.test(value)) problems.push("It still has square brackets [ ] in it.");
  const hostPart = afterScheme.slice(afterScheme.lastIndexOf("@") + 1);
  if (!/^[a-z0-9.-]+(:\d+)?\/[a-z0-9_]+(\?.*)?$/i.test(hostPart)) {
    problems.push(`The part after @ should look like host:port/postgres but is "${hostPart.slice(0, 60)}".`);
  }
  const userPart = afterScheme.slice(0, afterScheme.lastIndexOf("@"));
  const colon = userPart.indexOf(":");
  if (colon < 0) problems.push("There is no : between the user name and the password.");
  else {
    const password = userPart.slice(colon + 1);
    const bad = [...new Set(password.match(/[^A-Za-z0-9_.~%-]/g) || [])];
    if (bad.length) problems.push(`The password has characters that must be encoded: ${bad.join(" ")}`);
    if (/%(?![0-9A-Fa-f]{2})/.test(password)) problems.push("The password has a % that is not part of a %XX code.");
  }
  return problems;
}

function makePool() {
  const connectionString = cleanDatabaseUrl(process.env.DATABASE_URL);
  let parses = true;
  try {
    new URL(connectionString);
  } catch {
    parses = false;
  }
  const problems = describeDatabaseUrl(connectionString);
  if (!parses || problems.length) {
    throw new Error(
      `DATABASE_URL is not a valid address. ${problems.join(" ") || "Check it has no spaces or odd characters."}`
    );
  }
  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
  });
}

export function pool() {
  if (!globalForPool.__perennisPool) {
    globalForPool.__perennisPool = makePool();
  }
  return globalForPool.__perennisPool;
}

export async function query(text, params = []) {
  const result = await pool().query(text, params);
  return result.rows;
}

export async function transaction(work) {
  const client = await pool().connect();
  try {
    await client.query("begin");
    const value = await work(client);
    await client.query("commit");
    return value;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
