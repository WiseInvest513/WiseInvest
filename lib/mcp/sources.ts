import { normalize } from "@/lib/anthology/catalog";
import { z } from "zod";
import { addDaysToDateKey, getBeijingTodayKey, calendarEvents, sortCalendarEvents } from "@/lib/calendar-events";
import { getMarketDayPath, marketDays } from "@/lib/market-calendar";
import { getEventStory, stages } from "@/lib/market-notes";
import { defineTool, ToolError, WISE, TICKS } from "./core";
import { ticks } from "./ticks";


const keyword = z.string().trim().min(1).max(80);
const limit = z.number().int().min(1).max(20).default(6);
type MacroEvent = { date: string; title: string; at?: string; metric?: string; confirmation?: string; referencePeriod?: string; source?: string; url?: string };
type Macro = { status?: string; updated_at?: string; collection_issues?: { failed_days?: string[] }; data: { events: MacroEvent[]; releases: MacroEvent[] } };
type Earnings = { status: string; data: { updatedAt?: string; coverage: {
  date: string; status: string; checkedAt?: string; events: { name: string; symbol: string; session: string; confirmation: string; fiscalPeriod: string }[]
}[] } };
const date = z.string().date().describe("YYYY-MM-DD");
export const calendar = defineTool("get_market_calendar", "市场日历", "查宏观数据、财报时间和关联市场手记。主站日期为北京时间，WiseTicks 补充日历按美国当地日期单列。默认从今天起七天。beijing.events[].url 指向当日日程，仅有已发布手记时提供 read，原样传给 search_wise 阅读。", {
  from: date.optional(), to: date.optional(), query: keyword.optional().describe("如 CPI、美光或 MU"),
  kind: z.enum(["all", "macro", "earnings", "notes"]).default("all"), limit,
}, { from: "2026-12-15", to: "2026-12-16", query: "PPI" }, async ({ from = getBeijingTodayKey(), to = addDaysToDateKey(from, 6), query, kind, limit }) => {
  if (from > to || to > addDaysToDateKey(from, 30)) throw new ToolError("请按日期先后选择最多 31 天。");
  const within = (day: string) => day >= from && day <= to;
  const match = (...fields: (string | undefined)[]) => !query || normalize(fields.join(" ")).includes(normalize(query));
  const local = sortCalendarEvents(calendarEvents.filter(e => within(e.date))).flatMap(e => {
    const story = getEventStory(e);
    if ((kind === "notes" && !story) || (kind === "macro" && e.category === "美股财报") ||
        (kind === "earnings" && e.category !== "美股财报") || !match(e.title, e.description, story?.lead.title)) return [];
    const read = story ? { storyId: story.slug } : undefined;
    return [{ date: e.date, time: e.time, title: e.title, category: e.category, impact: e.impact, description: e.description,
      url: WISE + getMarketDayPath(e.date), read, notes: story?.entries.map(n => ({
        title: n.title, summary: n.summary, stage: stages[n.stage], recordedAt: n.recordedAt, url: WISE + story.href, read,
      })) }];
  });
  const warnings: string[] = [];
  const sources = [{ title: "Wise Invest 市场日历", url: WISE + "/market-calendar" }];
  const first = marketDays.at(-1);
  const last = marketDays[0];
  if (!first || from < first || to > last) warnings.push("主站已收录的日程范围为 " + first + " 至 " + last + "，范围外仅可参考补充日历。");
  for (const e of local.slice(0, limit)) {
    const note = e.notes?.[0];
    if (note) sources.push({ title: note.title, url: note.url });
  }
  const [macro, earnings] = await Promise.all([
    kind === "macro" || kind === "all" ? ticks<Macro>("/api/market/macro").then(m => Array.isArray(m?.data?.events) && Array.isArray(m?.data?.releases) ? m : null).catch(() => null) : undefined,
    kind === "earnings" || kind === "all" ? ticks<Earnings>("/api/market/earnings-calendar").then(e => Array.isArray(e?.data?.coverage) ? e : null).catch(() => null) : undefined,
  ]);
  if (macro === null || earnings === null) warnings.push("部分 WiseTicks 日历暂时不可用，结果可能不完整。");
  if (macro) {
    sources.push({ title: "WiseTicks 宏观日历", url: TICKS + "/stocks/macro" });
    if (macro.status === "stale") warnings.push("宏观日历快照已过期。");
    if (macro.collection_issues?.failed_days?.some(within)) warnings.push("宏观日历在所选日期有采集缺口。");
  }
  const macroItems = new Map<string, MacroEvent>();
  for (const e of [...(macro?.data.events ?? []), ...(macro?.data.releases ?? [])]) {
    if (!e || typeof e.title !== "string" || !within(e.date) || !match(e.title, e.metric)) continue;
    const key = [e.date, e.metric || e.title, e.at].join("/");
    if (!macroItems.has(key)) macroItems.set(key, { date: e.date, at: e.at, title: e.title, confirmation: e.confirmation, referencePeriod: e.referencePeriod, source: e.source });
  }
  const days = earnings?.data.coverage.filter(d => within(d.date)) ?? [];
  if (earnings) {
    sources.push({ title: "WiseTicks 财报日历", url: TICKS + "/stocks/earnings" });
    if (earnings.status === "stale" || days.some(d => d.status === "stale")) warnings.push("财报日历的快照已过期，预计日期可能调整。");
    if (days.some(d => d.status === "unavailable" || !Array.isArray(d.events)) || days.length < 1 + (Date.parse(to) - Date.parse(from)) / 86400000) warnings.push("财报数据没有覆盖完整查询区间。");
  }
  const reports = days.filter(d => Array.isArray(d.events)).flatMap(d => d.events.filter(e => match(e.symbol, e.name)).map(e => ({
    date: d.date, session: e.session, title: e.name, symbol: e.symbol, confirmation: e.confirmation, fiscalPeriod: e.fiscalPeriod, status: d.status,
  })));
  const economic = [...macroItems.values()].sort((a,b) => a.date.localeCompare(b.date));
  const highlights = [
    ...local.map(e => e.date + " · " + e.title + (e.notes ? "（含手记）" : "")),
    ...[...economic, ...reports].sort((a,b) => a.date.localeCompare(b.date)).map(e => e.date + " 美东 · " + e.title),
  ];
  return {
    summary: highlights.length ? from + " 至 " + to + "\n" + highlights.slice(0, Math.min(3, limit)).join("\n") : "所选范围暂无匹配记录，数据缺失时无法据此判断当天没有事件。",
    data: { from, to, beijing: { events: local.slice(0, limit), total: local.length, coverage: { first, last } },
      newYork: { macro: economic.slice(0, limit), macroTotal: economic.length, macroUpdatedAt: macro?.updated_at,
        earnings: reports.slice(0, limit), earningsTotal: reports.length, earningsUpdatedAt: earnings?.data.updatedAt } },
    sources, warnings,
  };
});
