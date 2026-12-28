import { timingSafeEqual } from "node:crypto";
import { runDaily } from "@/lib/mcp/automation/run";
import { readState } from "@/lib/mcp/automation/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;
let pending:ReturnType<typeof runDaily>|undefined;
const reply = (data:unknown, status:number) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });

export async function GET(request:Request) {
  const local = process.env.NODE_ENV !== "production" && process.env.MCP_AUTOMATION_LOCAL === "1";
  const secret = process.env.CRON_SECRET;
  if (!secret || (!local && (process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV !== "production"))) return reply({ error: "disabled" }, 503);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + secret);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return reply({ error: "unauthorized" }, 401);
  try {
    if (new URL(request.url).searchParams.get("report") === "1") {
      const state = await readState();
      if (!state) return reply({ error: "not_run" }, 503);
      const age = Date.now() - Date.parse(state.report.finished);
      const late = !Number.isFinite(age) || age < -60000 || age > 36 * 3600000;
      return reply({ report: state.report, history: state.history, late }, late || state.report.status !== "ok" ? 503 : 200);
    }
    pending ??= runDaily().finally(() => { pending = undefined; });
    const report = await pending;
    return reply(report, report.status === "failed" ? 503 : 200);
  } catch {
    console.error("[mcp-daily] failed to refresh or save report");
    return reply({ error: "refresh_failed" }, 503);
  }
}
