import { Redis } from "@upstash/redis";
import { timingSafeEqual } from "node:crypto";
import { canonicalArticle } from "@/lib/article-action-payload";
import { actions, shanghaiDay, type ArticleAction } from "@/lib/site-actions";

const fields = ["reads", "engaged", ...actions] as const;
const headers = { "Cache-Control": "no-store" };
const empty = (status: number) => new Response(null, { status, headers });
const key = (date: string) => "wise:article-actions:v1:" + date;
const validDate = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date)
  && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0,10) === date;

function database() {
  // Separate, opt-in namespace and credentials. Never fall back to production cache credentials.
  const url = process.env.ARTICLE_COUNTS_REDIS_URL, token = process.env.ARTICLE_COUNTS_REDIS_TOKEN;
  if (process.env.ARTICLE_COUNTS_ENABLED !== "1" || !url || !token) return;
  return new Redis({ url, token, retry: false });
}

// Each page sends a bounded set of increments on hide or route exit. No visitor,
// tab or read identifier is sent. Later hides add only newly executed actions.
export async function POST(req: Request) {
  const db = database();
  if (!db) return empty(404);
  const origin = new URL(req.url).origin;
  if (req.headers.get("origin") !== origin || req.headers.get("sec-fetch-site") !== "same-origin" ||
      req.headers.get("content-type") !== "application/json") return empty(403);
  const size = Number(req.headers.get("content-length"));
  if (!Number.isInteger(size) || size < 1 || size > 512) return empty(413);
  let body;
  try { body = await req.json(); } catch { return empty(400); }
  const { article, date, actions: list, read, engaged } = body ?? {};
  const now = Date.now();
  if (!canonicalArticle(article) || ![shanghaiDay(now), shanghaiDay(now-86400000)].includes(date)
      || typeof read !== "boolean" || typeof engaged !== "boolean" || !Array.isArray(list)
      || list.length > actions.length || new Set(list).size !== list.length || list.some(a => !actions.includes(a))
      || (!read && !list.length) || (read && engaged !== !!list.length) || (engaged && !list.length)) return empty(400);
  const increments = [...(read ? ["reads"] : []), ...(engaged ? ["engaged"] : []), ...list];
  try {
    const tx = db.multi();
    for (const field of increments) tx.hincrby(key(date), article + ":" + field, 1);
    await tx.expire(key(date), 35 * 86400).exec();
    return empty(204);
  } catch { return empty(503); }
}

export async function GET(req: Request) {
  const db = database(), token = process.env.ARTICLE_COUNTS_READ_TOKEN;
  if (!db || !token || token.length < 32) return empty(404);
  const expected = Buffer.from("Bearer " + token);
  const incoming = Buffer.from(req.headers.get("authorization") ?? "");
  if (incoming.length !== expected.length || !timingSafeEqual(incoming, expected)) return empty(403);
  const date = new URL(req.url).searchParams.get("date") || "";
  if (!validDate(date) || date > shanghaiDay(Date.now())) return empty(400);
  try {
    const values = await db.hgetall<Record<string, number>>(key(date)) ?? {};
    const ids = new Set(Object.keys(values).map(field => field.slice(0,field.lastIndexOf(":"))));
    const rows = [];
    const missingArticles: string[] = [];
    let invalidRows = 0;
    for (const article of ids) {
      const path = canonicalArticle(article);
      const counts = Object.fromEntries(fields.map(f => [f, Number(values[article + ":" + f] ?? 0)])) as Record<ArticleAction | "reads" | "engaged", number>;
      if (!path || !counts.reads || counts.engaged > counts.reads ||
          Object.values(counts).some(n => !Number.isSafeInteger(n) || n < 0) ||
          actions.some(a => counts[a] > counts.engaged) ||
          actions.reduce((sum,a) => sum + counts[a], 0) < counts.engaged) {
        invalidRows++;
        if (path) missingArticles.push(article);
        continue;
      }
      rows.push({ article, path, ...counts });
    }
    const first = process.env.ARTICLE_COUNTS_FIRST_FULL_DAY ?? "";
    const complete = rows.length > 0 && validDate(first) && date >= first && date < shanghaiDay(Date.now());
    return Response.json({ version: 1, source: "wise_invest", scope: "article_read", date, complete, rows, missingArticles, invalidRows }, { headers });
  } catch { return empty(503); }
}
