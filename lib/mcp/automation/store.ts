import { Pool } from "pg";
import { Redis } from "@upstash/redis";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Snapshot } from "./official";

const key = "wise:mcp:operations:v1";
const dir = join(process.cwd(), ".cache", "mcp-operations");
const local = () => process.env.NODE_ENV !== "production" && process.env.MCP_AUTOMATION_LOCAL === "1";
function db() {
  if (process.env.VERCEL_ENV !== "production" || process.env.NODE_ENV !== "production") return;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return new Redis({ url, token, retry: false, signal: () => AbortSignal.timeout(3000) });
}
// Keep this single rolling snapshot outside the main site's Prisma schema.
// Only an authenticated daily run can initialize or write the store.
let pool: Pool | undefined;
function postgres() {
  if (process.env.VERCEL_ENV !== "production" || process.env.NODE_ENV !== "production" || !process.env.DATABASE_URL) return;
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2, connectionTimeoutMillis: 4000,
      query_timeout: 5000, idleTimeoutMillis: 10000, allowExitOnIdle: true });
    pool.on("error", () => console.warn("[mcp] storage connection interrupted"));
  }
  return pool;
}

export type Report = {
  started:string; finished:string; status:"ok"|"degraded"|"failed"; issues:string[];
  stats:Record<string, number>; feeds:{key:string;state:string;count:number;reason?:string}[];
};
export type State={snapshot:Snapshot; report:Report; history:{started:string;status:string;issues:string[]}[]};

export async function readState():Promise<State|undefined> {
  if (local()) {
    try { return JSON.parse(await readFile(join(dir, "state.json"), "utf8")); }
    catch (e) { if ((e as NodeJS.ErrnoException).code === "ENOENT") return; throw e; }
  }
  const redis = db();
  if (redis) return (await redis.get<State>(key)) ?? undefined;
  const pg = postgres();
  if (!pg) return;
  try {
    const result = await pg.query<{payload:State}>(`SELECT payload FROM wise_mcp.daily_v1
      WHERE slot = 1 AND started > now() - interval '45 days'`);
    return result.rows[0]?.payload;
  } catch (error) {
    if ((error as {code?:string}).code === "42P01") return;
    throw error;
  }
}

export async function currentSchedule() {
  try {
    const state = await readState();
    if (state?.snapshot?.version === 1 && Array.isArray(state.snapshot.releases)) {
      const { finished, status, stats } = state.report;
      return { ...state.snapshot, lastCheck: { finished, status, official: stats.official, checkedLinks: stats.checkedLinks } };
    }
  } catch { console.warn("[mcp] schedule cache unavailable"); }
}

export async function saveState(snapshot:Snapshot, report:Report, previous?:State) {
  const { started, status, issues } = report;
  const state:State = { snapshot, report, history: [{ started, status, issues }, ...(previous?.history ?? [])].slice(0, 30) };
  if (local()) {
    await mkdir(dir, { recursive: true });
    const temp = join(dir, "next-" + Date.now() + "-" + process.pid + ".json");
    await writeFile(temp, JSON.stringify(state, null, 2), { mode: 0o600 });
    await rename(temp, join(dir, "state.json"));
    return;
  }
  const redis = db();
  if (!redis) {
    const pg = postgres();
    if (!pg) throw new Error("storage unavailable");
    await pg.query("CREATE SCHEMA IF NOT EXISTS wise_mcp");
    await pg.query(`CREATE TABLE IF NOT EXISTS wise_mcp.daily_v1 (
      slot smallint PRIMARY KEY CHECK (slot = 1), started timestamptz NOT NULL, payload jsonb NOT NULL
    )`);
    await pg.query(`INSERT INTO wise_mcp.daily_v1 AS current_run (slot, started, payload)
      VALUES (1, $1, $2::jsonb)
      ON CONFLICT (slot) DO UPDATE SET started = EXCLUDED.started, payload = EXCLUDED.payload
      WHERE current_run.started < EXCLUDED.started`, [started, JSON.stringify(state)]);
    return;
  }
  // One atomic publication. A slow retry must never replace a newer report.
  const commit = `
    local old=redis.call('GET',KEYS[1])
    if old and cjson.decode(old).report.started >= ARGV[1] then return 0 end
    redis.call('SET',KEYS[1],ARGV[2],'EX',3888000)
    return 1`;
  await redis.eval(commit, [key], [started, JSON.stringify(state)]);
}
