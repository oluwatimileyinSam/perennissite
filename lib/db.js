import "server-only";
import pg from "pg";

const { Pool, types } = pg;
// Return DATE columns as plain "YYYY-MM-DD" text, not Date objects.
types.setTypeParser(1082, (value) => value);

// One pool per server process, reused across requests and hot reloads.
const globalForPool = globalThis;

function makePool() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set.");
  }
  return new Pool({
    connectionString: process.env.DATABASE_URL,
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
