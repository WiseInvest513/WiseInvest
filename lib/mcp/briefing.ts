import { addDaysToDateKey, getBeijingTodayKey } from "@/lib/calendar-dates";
import { getMarketCalendarWeekStart, getMarketCalendarWeekPath, getMarketDayEvents } from "@/lib/market-calendar";
import { analysisFor, relatedHeadline } from "./event-analysis";
import { guides } from "./briefing-guides";
import { TICKS, WISE } from "./core";
import { validDate } from "./market-data";
import { recentNews } from "./news";
import { displayObservation, sameTopic, tracking } from "./event-track";
import type { Snapshot } from "./automation/official";
import { loadCalendar } from "./sources";

export function briefingWindow(question: string, today?: string) {
  const q = question.normalize("NFKC").replace(/\s/g, "");
  const when = q.match(/今天|今日|本周|这(?:一)?周|本星期|这(?:个)?星期|这(?:个)?礼拜|下周|下(?:个)?星期|下(?:个)?礼拜/g);
  if (!when || new Set(when).size > 1 || /20\d\d-\d\d-\d\d|(?:本周|这周|下周|星期|礼拜)[一二三四五六日天末]/.test(q)) return;
  if (!/大事|要闻|要事|重磅|重大|重要|重点|值得留意|关注|留意|注意|看点|日程|市场日历|财经日历|有哪些事件|有什么事件|市场手记|市场前瞻|市场风险|有(?:什么|哪些)风险|发生了什么/.test(q)) return;
  if (/注册|开户|入金|出金|提现|转账|教程|手续费|打新|新股|\bIPO\b|持仓|限购|溢价|邀请码|文章|买入|买币|下载|绑定|银行卡|密码|验证码|\d{6}/i.test(q)) return;
  today ??= getBeijingTodayKey();
  const label = when[0].startsWith("今") ? "今天" : when[0].startsWith("下") ? "下周" : "本周";
  const monday = getMarketCalendarWeekStart(today);
  const from = label === "今天" ? today : label === "下周" ? addDaysToDateKey(monday, 7) : monday;
  const to = label === "今天" ? today : addDaysToDateKey(from, 6);
  const market = /加密|币圈|比特币|以太坊|web3|BTC|ETH/i.test(q) ? "crypto" : /美股|纳指|标普|道琼斯/.test(q) ? "us" : "all";
  return { label, from, to, market } as const;
}

type Window = NonNullable<ReturnType<typeof briefingWindow>>;
const beijing = (ms:number) => new Date(ms + 8 * 3600000).toISOString();
const weights = { high: 3, medium: 2, low: 1 };

function shortDay(date: string) {
  return Number(date.slice(5, 7)) + "月" + Number(date.slice(8)) + "日";
}

function weekday(date: string) {
  return "周" + "日一二三四五六"[new Date(date).getUTCDay()];
}

function cell(text: string) {
  return text.replace(/\|/g, "｜").replace(/[\r\n]+/g, " ");
}

function link(label: string, url: string) {
  return "[" + label.replace(/[\\[\]\r\n]/g, " ") + "](" + url.replace(/\(/g, "%28").replace(/\)/g, "%29") + ")";
}

export async function marketBrief(window: Window, limit: number, candidate?:Snapshot) {
  const { label, from, to, market } = window;
  const [calendar, news] = await Promise.all([
    loadCalendar({ from, to, kind: "all", limit: Number.MAX_SAFE_INTEGER }, true, candidate),
    recentNews(market, 20),
  ]);
  const { beijing: local, newYork: us } = calendar.data;
  const now = Date.now();
  const clock = beijing(now);
  const today = clock.slice(0, 10);
  const events = local.events.map(({ date, time, title, impact, description, url, track, moved, officialUrl }) => {
    const passed = date < today || (date === today && /^\d\d:\d\d$/.test(time) && time <= clock.slice(11, 16));
    const event = getMarketDayEvents(date).find(e => e.time === time && e.title === title);
    const { watch, why, priority, guide, plain } = analysisFor(title, event);
    return { date, time, title, impact, passed, watch, why, priority, guide, plain, stars: weights[impact], description, url, track, moved, officialUrl, latest: track.latest };
  });
  const chronological = [...events];
  events.sort((a, b) => Number(a.passed) - Number(b.passed) || weights[b.impact] - weights[a.impact]
    || b.priority - a.priority || Number(Boolean(b.latest)) - Number(Boolean(a.latest)));
  const focus = events.slice(0, limit);
  const weekAgo = addDaysToDateKey(today, -7);
  const macro = us.macro.flatMap(item => {
    if (!item.verified && (us.macroStatus === "stale" || us.macroStatus === "unavailable")) return [];
    const localTime = item.at ? beijing(Date.parse(item.at)) : undefined;
    const date = localTime?.slice(0, 10) ?? item.date;
    const time = localTime?.slice(11, 16);
    const alias = item.title === "地区制造业调查" ? "制造业调查" : item.title;
    if (events.some(e => e.date === date && (sameTopic(e.title, item.title) ||
      (time === e.time && (e.title.includes(alias) || item.title.includes(e.title)))))) return [];
    const needsCheck = !validDate(item.checkedOn) || item.checkedOn < weekAgo || item.checkedOn > today;
    const { watch, why, plain, guide } = analysisFor(item.title);
    return [{ date, time, track: tracking(date, time, [], item.observations ?? []), passed: item.at ? Date.parse(item.at) <= now : undefined, needsCheck,
      zone: time ? "北京时间" : "美东日期", title: item.title, confirmation: item.confirmation,
      checkedOn: item.checkedOn, source: item.source, watch, why, plain, guide, priority: item.priority,
      stars: item.priority === 1 ? 3 : item.priority === 2 ? 2 : 1,
      url: item.url ?? TICKS + "/stocks/macro" }];
  }).sort((a, b) => Number(!!a.passed) - Number(!!b.passed) || Number(a.needsCheck) - Number(b.needsCheck)
    || (a.priority ?? 99) - (b.priority ?? 99) || a.date.localeCompare(b.date)).slice(0, limit);
  const earnings = us.earningsStatus === "stale" || us.earningsStatus === "unavailable" ? [] :
    us.earnings.filter(e => e.status !== "stale" && e.status !== "unavailable")
      .sort((a, b) => Number(b.confirmation === "confirmed") - Number(a.confirmation === "confirmed") || a.date.localeCompare(b.date))
      .slice(0, limit);

  const primary = focus.filter((e, i) => i < 4 || e.impact === "high");
  const supplement = macro.filter(e => !primary.length || (!e.needsCheck && (e.priority ?? 99) <= 2))
    .filter((e, i) => i < Math.max(0, Math.min(limit, 5) - primary.length) || (e.priority === 1 && !e.needsCheck && limit > 1));
  // Only include a note bound to the exact selected event. The site binds by date and title.
  const stories = primary.flatMap(e => e.latest ? [{
    day: beijing(Date.parse(e.latest.recordedAt)).slice(0, 10), eventDate: e.date, title: e.latest.title,
    stage: e.latest.stage, summary: e.latest.summary, asOf: e.latest.recordedAt, url: e.latest.url, read: e.latest.read,
  }] : []);
  const subjects = [...primary, ...supplement];
  const headlines = news.data.items.flatMap(item => {
    const event = subjects.find(e => relatedHeadline(e.title, item.title));
    return event ? [{ ...item, event: event.title }] : [];
  }).slice(0, 2);
  const main = { title: "Wise Invest 市场日历", url: WISE + "/market-calendar" };
  const original = !events.some(e => !e.moved) ? main : from === to ?
    { title: "Wise Invest 当日原文", url: events.find(e => !e.moved)!.url } :
    { title: "Wise Invest 本周完整日程", url: WISE + getMarketCalendarWeekPath(from) };
  if (label === "下周" && original !== main) original.title = "Wise Invest 下周完整日程";
  const warnings: string[] = [];
  if (!events.length) warnings.push(subjects.length || earnings.length
    ? "主站尚未收录这段日程，以下为补充日历，可能有遗漏。"
    : "暂时没有可核实的日程，稍后可再查。");
  else if (calendar.warnings.length) warnings.push("日历可能有遗漏，部分财报时间还没确定。");
  if (supplement.some(e => e.needsCheck)) warnings.push("标为待复核的时间可能调整。");

  const lines = ["**" + label + " · " + from + (from === to ? "" : " 至 " + to) + "（北京时间）**"];
  const links = [original];
  const ranked = [...subjects].sort((a, b) => Number(!!a.passed) - Number(!!b.passed) || b.stars - a.stars);
  const lead = ranked[0];
  const lesson = lead?.guide ? guides[lead.guide] : undefined;
  const timeKey = (time?: string) => time === "全天" ? "00:00" : time ?? "99:99";
  const ordered = [...subjects].sort((a, b) => a.date.localeCompare(b.date) ||
    timeKey(a.time).localeCompare(timeKey(b.time)));
  const followUps: string[] = [];
  let overview = "";
  if (lead) {
    const time = lead.time ? (from === to ? "" : shortDay(lead.date) + " ") + weekday(lead.date) + " " + lead.time : lead.date + "（美东日期）";
    const marker = lead.track.stage === "等待核实" ? "已过计划时间，结果待核实" : lead.track.stage === "公布前瞻" ? "重点" : lead.track.stage;
    const caution = "needsCheck" in lead && lead.needsCheck ? "（待复核）" : "";
    overview = "**30 秒看懂｜" + time + " " + lead.title + "（" + marker + "）" + caution + "**";
    const latest = "latest" in lead ? lead.latest : undefined;
    const hasResult = latest && latest.stage !== "公布前瞻";
    const print = lead.track.observations.find(o => o.actual);
    const takeaway = hasResult ? latest.summary : print ? displayObservation(print) :
      lead.passed ? "计划时间已过，尚未取得可核实的公布结果。" : lesson?.takeaway ?? lead.watch;
    overview += "\n\n" + takeaway;
    lines.push(overview);
    if (!events.length && warnings.length) lines.push(warnings.join(""));
    const rows = ordered.map(e => {
      const date = from === to ? "" : shortDay(e.date) + " ";
      const when = e.time ? date + e.time : shortDay(e.date) + "（美东）";
      const extra = [e.passed && (e.track.stage === "等待核实" ? "已过计划时间" : e.track.stage), "needsCheck" in e && e.needsCheck && "待复核"].filter(Boolean);
      const title = cell(link(e.title, e.url)) + (extra.length ? "（" + extra.join("，") + "）" : "");
      const reading = e.track.observations.find(o => o.actual) ?? (e.passed ? undefined : e.track.observations[0]);
      const plain = reading ? displayObservation(reading) : e.plain ?? (e.guide ? guides[e.guide].short : e.watch);
      if (reading) links.push({ title: "WiseTicks 宏观数据", url: TICKS + "/stocks/macro" });
      if ("officialUrl" in e && e.officialUrl) links.push({ title: e.title, url: e.officialUrl });
      links.push({ title: e.title, url: e.url });
      return "| " + when + " | " + "★".repeat(e.stars) + " | " + title + "。" + cell(plain) + " |";
    });
    lines.push(["| 时间 | 关注度 | 事件和看点 |", "|---|:---:|---|", ...rows].join("\n"));
    lines.push("星越多，越值得优先看。星级不预测涨跌。");
    if (lesson) {
      const situations = lesson.cases.map(([condition, effect]) => "- **" + condition + "**，" + effect);
      if (!hasResult && !print && !lead.passed) lines.push("**不同结果意味着什么？**\n\n" + situations.join("\n"));
      lines.push("**和你的投资有什么关系？**\n\n" + lesson.exposure.map(([asset, why]) => "- **" + asset + "**　" + why).join("\n"));
      followUps.push(...lesson.ask);
    } else {
      if (lead.why) lines.push(lead.why);
      followUps.push(lead.title + "会影响哪些行业？", "这次和上次相比，有什么变化？");
    }
    for (const story of stories) {
      lines.push(link("Wise 手记 · " + story.stage + "｜" + story.title, story.url)
        + (hasResult && story.url === latest.url ? "" : "\n\n" + story.summary));
      links.push({ title: story.title, url: story.url });
    }
  } else if (warnings.length) lines.push(warnings.join(""));
  if (limit >= 6 && chronological.length > primary.length) {
    const remaining = chronological.filter(e => !primary.includes(e));
    const days = [...new Set(remaining.map(e => e.date))];
    const rows = days.map(day => {
      const entries = remaining.filter(e => e.date === day);
      links.push({ title: shortDay(day) + "日程", url: entries[0].url });
      return "- " + link(shortDay(day), entries[0].url) + "　" + entries.map(e => e.time + " " + e.title + (e.passed ? "（已过计划时间）" : "")).join(" · ");
    });
    lines.push("**其余日程**\n\n" + rows.join("\n"));
  }
  if (earnings.length && !subjects.length) {
    const reports = earnings.slice(0, 3).map(e => e.date + " " + e.symbol + (e.confirmation === "confirmed" ? "（已确认）" : "（待核实）"));
    lines.push("美东财报日历 · " + reports.join("、") + "。关注业绩和下期指引的差异，可能影响个股和同行估值。");
    links.push({ title: "WiseTicks 财报日历", url: TICKS + "/stocks/earnings" });
  }
  for (const item of headlines) {
    const age = item.ageHours;
    const elapsed = age == null ? item.publishedAt : "采集时约 " + (age < 1 ? Math.round(age * 60) + " 分钟前" : age + " 小时前");
    lines.push("相关快讯（" + elapsed + "） · " + link(item.title, item.url));
    links.push({ title: item.title, url: item.url });
  }
  if (events.length && warnings.length) lines.push(warnings.join(""));
  lines.push(link(original.title, original.url));
  if (followUps.length) lines.push("**还可以问**\n\n" + followUps.map(q => "- " + q).join("\n"));
  const sources = links.filter((s, i) => links.findIndex(link => link.url === s.url) === i);
  const evidence = [
    { title: "市场日历", request: { name: "get_market_calendar", arguments: { from, to, limit: 20 } },
      summary: subjects.map(e => e.title).join("、"), warnings, sources: [original], summaryOnly: true, unavailable: false },
    ...(headlines.length ? [{
      title: "相关快讯", request: { name: "get_market_news", arguments: { view: "recent", market, limit: 20 } },
      data: { items: headlines }, summary: headlines.map(h => h.title).join("、"), warnings: [],
      sources: headlines.map(({ title, url }) => ({ title, url })), unavailable: false,
    }] : []),
  ];
  return {
    summary: lines.join("\n\n"), warnings, sources,
    data: {
      brief: { label, from, to, timeZone: "Asia/Shanghai", queriedAt: new Date(now).toISOString(), original,
        overview, leadTitle: lead?.title, scenarios: lead?.track.stage === "公布前瞻" ? lesson?.cases : undefined, assets: lesson?.exposure,
        focus, total: events.length, coverage: local.coverage, macro, earningsUS: earnings,
        macroUpdatedAt: us.macroUpdatedAt, macroCheckedAt: us.macroCheckedAt, earningsUpdatedAt: us.earningsUpdatedAt },
      stories, evidence, total: events.length + macro.length + earnings.length,
      results: [...focus, ...macro, ...earnings.map(e => ({ ...e, watch: "美东财报日历，核对确认状态和发布时段。", url: TICKS + "/stocks/earnings" }))]
        .slice(0, limit).map(e => ({ kind: "page", title: e.title, url: e.url, summary: e.watch, date: e.date })),
      guides: [], lessons: [], funding: [], otherRoutes: [], followUps,
    },
  };
}
