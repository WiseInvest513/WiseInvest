import { normalize } from "@/lib/anthology/catalog";
import { z } from "zod";
import { addDaysToDateKey, getBeijingTodayKey, calendarEvents, sortCalendarEvents } from "@/lib/calendar-events";
import { getMarketDayPath, marketDays } from "@/lib/market-calendar";
import { getEventStory, stages } from "@/lib/market-notes";
import { defineTool, ToolError, WISE, TICKS } from "./core";
import { timestamp, validDate } from "./market-data";
import { ticks } from "./ticks";
import reviewed from "./reviewed-releases.json";
import { currentSchedule } from "./automation/store";
import type { Snapshot } from "./automation/official";
import { beijingTime, nearDate, observation, sameTopic, tracking, type Observation } from "./event-track";


const keyword = z.string().trim().min(1).max(80);
const limit = z.number().int().min(1).max(20).default(6);
type MacroEvent = { verified?:boolean; observations?: Observation[]; checkedOn?: string; priority?: number; date: string; title: string; at?: string; metric?: string; confirmation?: string; referencePeriod?: string; source?: string; url?: string };
type Macro = { status?: string; last_checked_at?: string; updated_at?: string; collection_issues?: { failed_days?: string[] }; data: { events: MacroEvent[]; releases: MacroEvent[] } };
type Earnings = { status: string; data: { updatedAt?: string; coverage: {
  date: string; status: string; checkedAt?: string; events: { name: string; symbol: string; session: string; confirmation: string; fiscalPeriod: string }[]
}[] } };
const date = z.string().date().describe("YYYY-MM-DD");
export const calendar = defineTool("get_market_calendar", "市场日历", "查宏观数据、财报时间和关联市场手记。主站日期为北京时间，WiseTicks 补充日历按美国当地日期单列。默认从今天起七天。问今天、本周、下周有什么大事时，先用 search_wise 传原问联查快讯、日历和手记。beijing.events[].url 指向当日日程，仅有已发布手记时提供 read，原样传给 search_wise 阅读。", {
  from: date.optional(), to: date.optional(), query: keyword.optional().describe("如 CPI、美光或 MU"),
  kind: z.enum(["all", "macro", "earnings", "notes"]).default("all"), limit,
}, { from: "2026-12-15", to: "2026-12-16", query: "PPI" }, args => loadCalendar(args));

type CalendarInput = {
  from?: string; to?: string; query?: string; kind: "all" | "macro" | "earnings" | "notes"; limit: number;
};
// A briefing ranks the whole window before truncation. A timed US release
// from the previous evening can belong to the current Beijing day.
export async function loadCalendar({ from = getBeijingTodayKey(), to = addDaysToDateKey(from, 6), query, kind, limit }: CalendarInput, briefing = false, candidate?: Snapshot) {
  if (from > to || to > addDaysToDateKey(from, 30)) throw new ToolError("请按日期先后选择最多 31 天。");
  const within = (day: string) => day >= from && day <= to;
  const macroFrom = briefing ? addDaysToDateKey(from, -1) : from;
  const match = (...fields: (string | undefined)[]) => !query || normalize(fields.join(" ")).includes(normalize(query));
  const today = getBeijingTodayKey();
  const snapshot = candidate ?? await currentSchedule();
  const verified = (snapshot?.releases ?? []).filter(e => validDate(e.checkedOn) && e.checkedOn <= today &&
    e.checkedOn >= addDaysToDateKey(today, -7) && validDate(e.date) && e.verified && /^https:\/\/(?:www\.)?(?:bls\.gov|bea\.gov|federalreserve\.gov|ismworld\.org|newyorkfed\.org|census\.gov)\//.test(e.url));
  const warnings: string[] = [];
  if (snapshot && snapshot.refreshed < addDaysToDateKey(today, -1)) warnings.push("官方日程核验已延迟。");
  const local = sortCalendarEvents(calendarEvents).flatMap(e => {
    const publisher = verified.find(v => v.at && sameTopic(e.title, v.title) && nearDate(e.date, beijingTime(v.at).date));
    const timing = publisher?.at ? beijingTime(publisher.at) : e;
    if (!within(timing.date)) return [];
    const moved = timing.date !== e.date || timing.time !== e.time;
    const story = getEventStory(e);
    if ((kind === "notes" && !story) || (kind === "macro" && e.category === "美股财报") ||
        (kind === "earnings" && e.category !== "美股财报") || !match(e.title, e.description, story?.lead.title)) return [];
    const read = story ? { storyId: story.slug } : undefined;
    if (moved) warnings.push(e.title + " 的日程已按发布机构调整。");
    return [{ date: timing.date, time: timing.time, originalDate: e.date, officialUrl: publisher?.url,
      checkedOn: publisher?.checkedOn, moved, title: e.title, category: e.category, impact: e.impact, description: e.description,
      url: moved && publisher ? publisher.url : WISE + getMarketDayPath(e.date), read,
      notes: story?.entries.filter(n => Date.parse(n.recordedAt) <= Date.now()).map(n => ({
        title: n.title, summary: n.summary, stage: stages[n.stage], recordedAt: n.recordedAt, url: WISE + story.href, read,
      })) }];
  });
  local.sort((a, b) => a.date.localeCompare(b.date));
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
  if (macro === null || earnings === null || macro?.status === "unavailable" || earnings?.status === "unavailable") warnings.push("部分 WiseTicks 日历暂时不可用，结果可能不完整。");
  if (macro) {
    sources.push({ title: "WiseTicks 宏观日历", url: TICKS + "/stocks/macro" });
    if (macro.status === "stale") warnings.push("宏观日历快照已过期。");
    if (Array.isArray(macro.collection_issues?.failed_days) && macro.collection_issues.failed_days.some(day => day >= macroFrom && day <= to)) warnings.push("宏观日历在所选日期有采集缺口。");
  }
  const macroItems = new Map<string, MacroEvent>();
  const incoming = [...(macro?.data.events ?? []), ...(macro?.data.releases ?? [])];
  // Reconcile before filtering the date range: a release may have moved to another day.
  // A newer upstream check takes precedence over a dated editorial verification.
  const releases: MacroEvent[] = incoming.filter(e => e && typeof e.title === "string" && validDate(e.date)).map(e => ({ ...e, verified: false }));
  for (const item of [...reviewed, ...verified]) {
    if (item.checkedOn > today || kind === "notes" || kind === "earnings") continue;
    const date = "date" in item ? item.date : item.at.slice(0, 10);
    const sameRelease = (e: MacroEvent) => (sameTopic(e.title, item.title) || (item.metric === "nfp" && e.metric === "nfp"))
      && Math.abs(Date.parse(date) - Date.parse(e.date)) <= 3 * 86400000;
    if (releases.some(e => sameRelease(e) && ((e.verified && e.checkedOn! > item.checkedOn) || (validDate(e.checkedOn) && e.checkedOn <= today && e.checkedOn > item.checkedOn)))) continue;
    for (let i = releases.length - 1; i >= 0; i--) if (sameRelease(releases[i])) releases.splice(i, 1);
    releases.push({ ...item, date, confirmation: "confirmed", verified: true });
  }
  // Keep separate GDP, PCE, core and headline prints even at an identical timestamp.
  const usable = macro?.status !== "stale" && macro?.status !== "unavailable";
  const figures = usable ? incoming.flatMap(e => { const o = observation(e); return o ? [o] : []; })
    .sort((a, b) => Number(!!b.actual) - Number(!!a.actual) || Date.parse(b.capturedAt) - Date.parse(a.capturedAt)) : [];
  const observationsFor = (title:string, at:string|undefined) => !at ? [] :
    figures.filter(o => Date.parse(o.at) === Date.parse(at) && sameTopic(o.title, title))
      .filter((o, i, all) => all.findIndex(x => x.title === o.title) === i).slice(0, 8);
  const trackedLocal = local.map(e => {
    const at = /^\d\d:\d\d$/.test(e.time) ? e.date + "T" + e.time + ":00+08:00" : undefined;
    const observations = observationsFor(e.title, at);
    return { ...e, observations, track: tracking(e.date, e.time, e.notes ?? [], observations) };
  });
  for (const e of releases) {
    if (!e || typeof e.title !== "string" || !e.title.trim() || !validDate(e.date) || !match(e.title, e.metric)) continue;
    const at = timestamp(e.at, true);
    const day = briefing && at ? new Date(Date.parse(at) + 8 * 3600000).toISOString().slice(0, 10) : e.date;
    if (!within(day)) continue;
    const key = [e.date, e.title, e.at].join("/");
    if (!macroItems.has(key)) macroItems.set(key, { date: e.date, at: at ?? undefined, title: e.title, confirmation: e.confirmation,
      referencePeriod: e.referencePeriod, source: e.source, checkedOn: e.checkedOn, priority: e.priority, metric: e.metric,
      observations: observationsFor(e.title, at ?? undefined),
      verified: !!e.verified, url: [...reviewed, ...verified].find(item => item.url === e.url && item.title === e.title && item.at === e.at)?.url });
  }
  const days = earnings?.data.coverage.filter(d => d && within(d.date)) ?? [];
  if (earnings) {
    sources.push({ title: "WiseTicks 财报日历", url: TICKS + "/stocks/earnings" });
    if (earnings.status === "stale" || days.some(d => d.status === "stale")) warnings.push("财报日历的快照已过期，预计日期可能调整。");
    if (days.some(d => d.status === "unavailable" || !Array.isArray(d.events)) || days.length < 1 + (Date.parse(to) - Date.parse(from)) / 86400000) warnings.push("财报数据没有覆盖完整查询区间。");
  }
  const reports = days.filter(d => Array.isArray(d.events)).flatMap(d => d.events.filter(e => e && typeof e.symbol === "string" && typeof e.name === "string" && match(e.symbol, e.name)).map(e => ({
    date: d.date, session: e.session, title: e.name, symbol: e.symbol, confirmation: e.confirmation, fiscalPeriod: e.fiscalPeriod, status: d.status,
  })));
  const economic = [...macroItems.values()].sort((a, b) => a.date.localeCompare(b.date));
  for (const item of [...trackedLocal.slice(0, limit).map(e => ({ title: e.title, url: e.officialUrl })), ...economic.slice(0, limit)]) {
    if (item.url && !sources.some(s => s.url === item.url)) sources.push({ title: item.title + " · 发布机构", url: item.url });
  }
  const highlights = [
    ...local.map(e => e.date + " · " + e.title + (e.notes ? "（含手记）" : "")),
    ...[...economic, ...reports].sort((a, b) => a.date.localeCompare(b.date)).map(e => e.date + " 美东 · " + e.title),
  ];
  return {
    summary: highlights.length ? from + " 至 " + to + "\n" + highlights.slice(0, Math.min(3, limit)).join("\n") : "所选范围暂无匹配记录，数据缺失时无法据此判断当天没有事件。",
    data: { from, to, lastCheck: snapshot && "lastCheck" in snapshot ? snapshot.lastCheck : undefined, beijing: { events: trackedLocal.slice(0, limit), total: local.length, coverage: { first, last } },
      newYork: { macroStatus: macro?.status, macroCheckedAt: macro?.last_checked_at, earningsStatus: earnings?.status, macro: economic.slice(0, limit), macroTotal: economic.length, macroUpdatedAt: macro?.updated_at,
        earnings: reports.slice(0, limit), earningsTotal: reports.length, earningsUpdatedAt: earnings?.data.updatedAt } },
    sources, warnings,
  };
}
