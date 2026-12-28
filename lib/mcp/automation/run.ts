import { addDaysToDateKey, getBeijingTodayKey } from "@/lib/calendar-dates";
import { marketStories } from "@/lib/market-notes";
import { briefingWindow, marketBrief } from "../briefing";
import { beijingTime, sameTopic, topicOf } from "../event-track";
import { WISE } from "../core";
import { recentNews } from "../news";
import { search } from "../research";
import { loadCalendar } from "../sources";
import { refreshOfficial, type Snapshot } from "./official";
import { readState, saveState, type Report } from "./store";

async function checkLinks(urls:Set<string>) {
  const paths = [...urls].filter(s => s.startsWith(WISE + "/daily/") || s.startsWith(WISE + "/market-calendar") || s.startsWith(WISE + "/articles/"));
  const failures:string[] = [];
  let next = 0;
  const list = paths.slice(0, 16);
  await Promise.all(Array.from({ length: 4 }, async() => {
    while (next < list.length) {
      const url = list[next++];
      try {
        const res = await fetch(url, { method: "HEAD", redirect: "manual", credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(4000) });
        if (res.ok) continue;
      } catch {}
      failures.push(new URL(url).pathname);
    }
  }));
  return { attempted: list.length, failures };
}

export async function inspect(today:string, snapshot:Snapshot, verify = checkLinks) {
  const issues:string[] = [];
  const stats:Record<string, number> = { official: snapshot.releases.length };
  const links = new Set<string>();
  const check = async (key:string, task:()=>Promise<void>) => {
    try { await task(); } catch { issues.push(key + " 查询失败"); }
  };
  await Promise.all([
    check("日历", async() => {
      const end = addDaysToDateKey(today, 27);
      const { data: { beijing, newYork }, warnings } = await loadCalendar({ from: today, to: end, kind: "all", limit: 2000 }, true, snapshot);
      stats.localEvents = beijing.total;
      stats.macroEvents = newYork.macroTotal;
      stats.earnings = newYork.earningsTotal;
      if (!beijing.coverage.last || beijing.coverage.last < end) issues.push("主站日程未覆盖未来四周");
      issues.push(...warnings.filter(s => !s.startsWith("主站已收录")));
      const checked = Date.parse(newYork.macroCheckedAt ?? "");
      if (!Number.isFinite(checked) || checked > Date.now() + 60000 || Date.now() - checked > 48 * 3600000) issues.push("宏观数据超过两天未成功核对或缺日期");
      const all = [...beijing.events, ...newYork.macro.flatMap(e => {
        if (!e.verified && ["stale", "unavailable"].includes(newYork.macroStatus ?? "")) return [];
        const date = e.at ? beijingTime(e.at).date : e.date;
        if (beijing.events.some(b => b.date === date && sameTopic(b.title, e.title))) return [];
        return [{ date }];
      })];
      for (let i = 0; i < 4; i++) {
        const start = addDaysToDateKey(today, i * 7);
        const week = all.filter(e => e.date >= start && e.date <= addDaysToDateKey(start, 6));
        stats["week" + (i + 1)] = week.length;
        if (!week.length) issues.push(start + " 起一周没有日程");
      }
    }),
    check("快讯", async() => {
      const r = await recentNews("all", 8);
      for (const feed of r.data.feeds) {
        stats[feed.market + "News"] = r.data.items.filter(e => e.market === feed.market).length;
        if (feed.status !== "fresh" || !stats[feed.market + "News"]) issues.push(feed.market + " 快讯过期或缺失");
      }
    }),
    check("公布结果", async() => {
      const { data } = await loadCalendar({ from: addDaysToDateKey(today, -3), to: today, kind: "macro", limit: 300 }, true, snapshot);
      const missing = data.beijing.events.filter(e => e.impact === "high" && topicOf(e.title) && e.track.stage === "等待核实" &&
        Date.now() - Date.parse(e.date + "T" + e.time + ":00+08:00") > 6 * 3600000);
      const external = data.newYork.macro.filter(e => e.priority === 1 && e.at && e.verified &&
        Date.now() - Date.parse(e.at) > 6 * 3600000 && !e.observations?.some(o => o.actual) &&
        !data.beijing.events.some(b => b.date === beijingTime(e.at!).date && sameTopic(b.title, e.title)));
      const overdue = [...missing, ...external];
      stats.overdue = overdue.length;
      if (overdue.length) issues.push("重要事件缺少结果或手记 " + overdue.slice(0, 4).map(m => m.title).join("、"));
    }),
    ...["今天", "本周", "下周"].map(label => check(label, async() => {
      const r = await marketBrief(briefingWindow(label + "有什么大事？", today)!, 6, snapshot);
      const b = r.data.brief;
      if (!b.leadTitle && !b.earningsUS.length) issues.push(label + " 无可用日程");
      if (!r.summary.includes(b.original.url) || (b.leadTitle && (!b.overview || !r.data.followUps.length))) issues.push(label + " 回答不完整");
      if (b.focus.some(e => e.date < b.from || e.date > b.to || !e.watch || !e.why)) issues.push(label + " 有越界或解读缺项");
      r.sources.forEach(s => links.add(s.url));
    })),
    check("原文", async() => {
      const { data } = await search.run({ kind: "catalog", limit: 1 }) as {data:{guides:{articleId:string;url:string;revision:string}[]}};
      const item = data.guides[0];
      const read = await search.run({ articleId: item.articleId });
      if ((read.data as {revision?:string}).revision !== item.revision) issues.push("文章目录与原文版本不一致");
      links.add(item.url);
      const story = marketStories.find(s => Date.parse(s.latest.recordedAt) <= Date.now());
      if (!story) throw new Error();
      const note = await search.run({ storyId: story.slug });
      if (note.asOf !== story.latest.recordedAt) issues.push("最新手记与原文不一致");
      links.add(WISE + story.href);
      stats.noteAgeHours = Math.floor((Date.now() - Date.parse(story.latest.recordedAt)) / 3600000);
      if (stats.noteAgeHours > 168) issues.push("超过一周没有新市场手记");
    }),
  ]);
  await check("原文链接", async() => {
    const { attempted, failures } = await verify(links);
    stats.checkedLinks = attempted;
    if (failures.length) issues.push("原文链接待复查 " + failures.join("、"));
  });
  return { stats, issues };
}

export async function runDaily() {
  const started = new Date().toISOString();
  const today = getBeijingTodayKey();
  const old = await readState();
  const { snapshot, sources } = await refreshOfficial(today, old?.snapshot);
  const { stats, issues } = await inspect(today, snapshot);
  for (const f of sources) if (["error", "retained"].includes(f.state)) issues.push(f.key + (f.state === "retained" ? " 使用上次核验" : " 官方核验失败"));
  for (const f of sources) if (f.state === "conflict") issues.push(f.key + " 发布机构日程存在冲突");
  const status:Report["status"] = !stats.localEvents && !stats.macroEvents ? "failed" : issues.length ? "degraded" : "ok";
  const report:Report = { started, finished: new Date().toISOString(), stats, status, issues: [...new Set(issues)],
    feeds: sources.map(({ key, state, count, reason }) => ({ key, state, count, reason })) };
  await saveState(snapshot, report, old);
  if (status !== "ok") console.warn("[mcp-daily]", report.status, report.issues);
  return report;
}
