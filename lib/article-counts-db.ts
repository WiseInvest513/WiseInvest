import { Pool, type PoolConfig } from "pg";
import { actions } from "./site-actions";

const fields = ["reads", "engaged", ...actions] as const;
type Counts = Record<(typeof fields)[number], number>;
type Role = "reader" | "writer";
type Slot = { pool?: Pool; active: number; until: number; failures: number };

// Pool limits are per warm instance. Use Neon pooled endpoints and limited SQL
// roles as a second boundary across instances, never the Wise ID connection.
const slots: Record<Role, Slot> = {
  reader: { active: 0, until: 0, failures: 0 },
  writer: { active: 0, until: 0, failures: 0 },
};

function config(role: Role): PoolConfig | undefined {
  if (process.env.ARTICLE_COUNTS_ENABLED !== "1") return;
  const raw = role === "reader" ? process.env.ARTICLE_COUNTS_READER_URL : process.env.ARTICLE_COUNTS_WRITER_URL;
  if (!raw) return;
  try {
    const url = new URL(raw);
    if (!["postgresql:", "postgres:"].includes(url.protocol) ||
        !/^[a-z0-9-]+-pooler\.[a-z0-9.-]+\.neon\.tech$/.test(url.hostname) ||
        url.username !== "article_counts_" + role || !url.password ||
        (url.port && url.port !== "5432") || !/^\/[\w-]+$/.test(url.pathname)) return;
    // Pass explicit options, not arbitrary DSN parameters or pg environment defaults.
    return {
      host: url.hostname, port: 5432, user: url.username,
      database: url.pathname.slice(1), password: decodeURIComponent(url.password),
      ssl: { rejectUnauthorized: true }, enableChannelBinding: true,
      application_name: "wise_article_" + role, max: role === "writer" ? 2 : 1,
      connectionTimeoutMillis: 1200, query_timeout: 900, idleTimeoutMillis: 15000,
      maxLifetimeSeconds: 300, allowExitOnIdle: true,
    };
  } catch { return; }
}

export function countsConfigured(role: Role) {
  return !!config(role);
}

function backoff(slot: Slot) {
  slot.failures = Math.min(slot.failures + 1, 5);
  slot.until = Date.now() + Math.min(60000, 4000 * 2 ** (slot.failures - 1));
}

async function query(role: Role, sql: string, params: (string | number)[]) {
  const slot = slots[role];
  const options = config(role);
  if (!options || Date.now() < slot.until || slot.active >= (role === "writer" ? 6 : 2))
    throw new Error("Article counts unavailable");
  slot.active++;
  try {
    if (!slot.pool) {
      slot.pool = new Pool(options);
      slot.pool.on("error", () => backoff(slot));
    }
    // No automatic replay: the first attempt may have committed before a timeout.
    const result = await slot.pool.query(sql, params);
    slot.failures = 0;
    return result.rows;
  } catch {
    backoff(slot);
    throw new Error("Article counts unavailable");
  } finally {
    slot.active--;
  }
}

// SQL identifiers come exclusively from the fixed field list. Updates commute
// even when a browser's visibility and pagehide requests arrive out of order.
const columns = fields.map(f => '"' + f + '"').join(", ");
const upsert = `INSERT INTO public.article_action_daily AS a ("day", "article", ${columns})
 VALUES ($1::date, $2, ${fields.map((_, i) => "$" + (i + 3)).join(", ")})
 ON CONFLICT ("day", "article") DO UPDATE SET
 ${fields.map(f => `"${f}" = a."${f}" + EXCLUDED."${f}"`).join(", ")}`;

export function incrementCounts(date: string, article: string, counts: Counts) {
  return query("writer", upsert, [date, article, ...fields.map(f => counts[f])]);
}

export function readCounts(date: string) {
  return query("reader", `SELECT "article", ${columns} FROM public.article_action_daily
    WHERE "day" = $1::date ORDER BY "article"`, [date]);
}
