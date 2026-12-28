import { addDaysToDateKey, getBeijingTodayKey } from "@/lib/calendar-dates";
import { getStoryBySlug } from "@/lib/market-notes";
import { ToolError, TICKS, WISE } from "./core";
import { eventLibrary } from "./event-library";
import { beijingTime, displayObservation, topicOf, tracking } from "./event-track";
import { validDate } from "./market-data";
import { loadCalendar } from "./sources";

const calendar = { title: "Wise Invest 市场日历", url: WISE + "/market-calendar" };
const macro = { title: "WiseTicks 宏观数据", url: TICKS + "/stocks/macro" };
const datePattern = /\d{4}-\d{2}-\d{2}/;

export function eventCatalog() {
  const events = Object.entries(eventLibrary).map(([id, { name }]) => ({ id, name, read: { kind: "event", query: id } }));
  return { summary: events.map(e => e.name).join("、"), data: { events }, sources: [calendar] };
}

// Keep multi-topic, portfolio and article questions on the general search path.
export function eventIntent(query:string) {
  const s = query.replace(datePattern, "").replace(/[\s？?]/g, "");
  const topic = topicOf(s);
  // Company questions need their own ticker and reporting period.
  if (!topic || topic === "earnings" || /中国|日本|英国|欧元区|加拿大|澳洲|澳大利亚|文章|教程|手记原文|和(?!收盘)|与|对比|区别|、|本周|下周|今天|昨天|明天|上周|上月/.test(s)) return false;
  return /^(?:什么是|怎么看懂).{2,15}$/.test(s) ||
    /^.{2,18}?(?:是什么|什么意思|何时公布|什么时候公布|公布了吗|公布结果|数据怎么样|市场反应|收盘复盘|公布后市场反应和收盘复盘)$/.test(s);
}

type Entry={
  date:string;time?:string;title:string;url:string;officialUrl?:string;checkedOn?:string;
  track:ReturnType<typeof tracking>;needsCheck?:boolean;
};

function lessonSummary(lesson: typeof eventLibrary[string], withExample = false) {
  return ["**" + lesson.name + "**　" + lesson.meaning,
    withExample && lesson.example, lesson.watch + lesson.impact].filter(Boolean).join("\n\n");
}

const weekday = (date: string) => "周" + "日一二三四五六"[new Date(date).getUTCDay()];
function scheduleLine(e: Entry, direct: boolean) {
  const title = e.title.replace(/[\[\]\\\r\n]/g, " ");
  const linked = "[" + title + "](" + (e.officialUrl ?? e.url) + ")";
  const when = e.time ? e.date + "（" + weekday(e.date) + "）" + e.time + "（北京时间）" : e.date + "（美东日期，时间待定）";
  if (direct && e.track.stage === "公布前瞻" && e.time) {
    return "**" + when + "**　" + (e.needsCheck ? "预计公布" : "将公布") + linked + (e.needsCheck ? "，时间待复核。" : "。");
  }
  const status = e.track.stage + (e.needsCheck ? "（日程待复核）" : "");
  return "**" + when + "**　" + linked + " · " + status;
}

function percentChange(value: number) {
  if (value === 0) return "持平";
  return (value > 0 ? "上涨 " : "下跌 ") + Math.abs(value) + "%";
}

// Only use a chart belonging to the exact visible release. A different unit,
// period or layout must not silently turn into a monthly percentage.
function ppiResult(track: Entry["track"]) {
  const result = track.timeline.findLast(n => n.stage === "公布结果");
  if (!result?.read) return;
  const source = getStoryBySlug(result.read.storyId)?.entries.find(n =>
    n.stage === "result" && n.recordedAt === result.recordedAt && n.title === result.title);
  const chart = source?.visual;
  const monthly = source?.monthly;
  if (!monthly || !chart || chart.unit !== "%" || !/PPI/i.test(chart.title) || !/环比/.test(chart.caption)) return;
  const [year, month] = monthly.period.split("-");
  if (chart.period.replace(/\s/g, "") !== year + "年" + Number(month) + "月") return;
  const value = (name: string) => chart.rows.find(r => r.label === name)?.value;
  if (!Number.isFinite(monthly.change) || value("整体环比") !== monthly.change) return;
  const goods = value("商品"), services = value("服务");
  const detail = goods != null && services != null && Number.isFinite(goods) && Number.isFinite(services)
    ? "，其中商品价格" + percentChange(goods) + "，服务价格" + percentChange(services) : "";
  return Number(month) + " 月美国 PPI 比上月" + percentChange(monthly.change) + detail + "。";
}

function reviewOverview(id: string, entry: Entry) {
  const review = entry.track.timeline.findLast(n => n.stage === "收盘复盘");
  if (!review) return;
  const result = id === "ppi" ? ppiResult(entry.track) : undefined;
  // Keep the original close if the note doesn't explicitly compare both markets.
  const yields = review.summary.match(/两年期美债收益率从盘前的\s*\d+(?:\.\d+)?%\s*(回落|下降|升至|上升|升到)/);
  const stocks = review.summary.match(/标普\s*500\s*则?从(高开|低开)走到(收跌|收涨)/);
  if (yields && stocks) {
    const direction = /回落|下降/.test(yields[1]) ? "低于" : "高于";
    const turn = (stocks[1] === "高开") === (stocks[2] === "收跌") ? "，最终却" : "，最终";
    return (result ?? "") + "到收盘时，两年期美债收益率" + direction + "盘前水平。标普 500 " + stocks[1] + turn + stocks[2] + "。";
  }
  return (result ?? "") + review.summary;
}

export async function queryEvent(query:string) {
  const id = Object.hasOwn(eventLibrary, query) ? query : topicOf(query);
  if (!id || !eventLibrary[id]) throw new ToolError("请指定一个事件，如 CPI、非农或美联储会议纪要。省略 query 可查看主题。");
  if (id === "earnings") return { summary: lessonSummary(eventLibrary[id]), data: { id, lesson: eventLibrary[id], events: [] }, sources: [calendar] };
  const day = query.match(datePattern)?.[0];
  if (day && !validDate(day)) throw new ToolError("请使用有效的 YYYY-MM-DD 北京日期。");
  const lesson = eventLibrary[id];
  const today = getBeijingTodayKey();
  const windows = day ? [[day, day]] : [[addDaysToDateKey(today, -30), addDaysToDateKey(today, -1)], [today, addDaysToDateKey(today, 30)]];
  const frames = await Promise.all(windows.map(([from, to]) => loadCalendar({ from, to, kind: "macro", limit: 500 }, true)));
  const entries:Entry[] = [];
  for (const { data: { beijing, newYork } } of frames) {
    for (const e of beijing.events) if (topicOf(e.title) === id) {
      const { date, time, title, url, officialUrl, checkedOn, track } = e;
      entries.push({ date, time, title, url, officialUrl, checkedOn, track });
    }
    for (const e of newYork.macro) {
      if (topicOf(e.title) !== id || (!e.verified && ["stale", "unavailable"].includes(newYork.macroStatus ?? ""))) continue;
      const { date, time } = e.at ? beijingTime(e.at) : { date: e.date, time: undefined };
      if ((!time && day) || entries.some(v => v.date === date && (!time || time === v.time))) continue;
      const needsCheck = !validDate(e.checkedOn) || e.checkedOn < addDaysToDateKey(today, -7) || e.checkedOn > today;
      entries.push({ date, time, title: e.title, url: e.url ?? macro.url, checkedOn: e.checkedOn, needsCheck,
        track: tracking(date, time, [], e.observations ?? []) });
    }
  }
  entries.sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
  const previous = entries.filter(e => e.track.stage !== "公布前瞻").at(-1);
  const next = entries.find(e => e.track.stage === "公布前瞻");
  const asksTime = /下次|何时公布|什么时候公布/.test(query);
  const asksPast = /上次|最近一次|复盘|市场反应|公布结果|公布了吗/.test(query);
  const definition = /什么是|是什么|什么意思|怎么看懂/.test(query);
  const omitPrevious = (asksTime && !asksPast) || (definition && previous?.track.stage === "等待核实");
  const selected = day ? entries.slice(0, 4) :
    [omitPrevious ? undefined : previous,
      asksPast ? undefined : next].filter((e):e is Entry => !!e);
  const lessonText = lessonSummary(lesson, definition);
  const recap = (asksPast || day) && selected.length === 1 ? reviewOverview(id, selected[0]) : undefined;
  const noRecord = day ? day + " 暂无匹配记录，日程可能尚未收录。" :
    asksTime && !asksPast ? "未来 30 天内暂未查到下次公布时间。" :
    asksPast ? "过去 30 天内暂未查到对应记录。" : "前后各 30 天内暂无匹配记录，日程可能尚未收录。";
  const overview = asksTime ? (selected.length ? scheduleLine(selected[0], true) : noRecord)
    : recap ? "**先看结论**　" + recap : undefined;
  const lines = [overview ?? lessonText];
  const sources = [calendar];
  for (const e of selected) {
    sources.push({ title: e.title, url: e.url });
    if (e.officialUrl) sources.push({ title: "官方日程", url: e.officialUrl });
    if (!asksTime || e !== selected[0]) lines.push(scheduleLine(e, false));
    if (e.track.stage === "等待核实") lines.push("计划时间已过，暂未取得可核实的公布结果。");
    for (const o of e.track.observations) {
      if (!o.actual && e.track.stage !== "公布前瞻") continue;
      sources.push(macro);
      lines.push("[" + displayObservation(o).replace(/[\[\]\\\r\n]/g, " ") + "](" + macro.url + ")");
    }
    for (const n of e.track.timeline) {
      sources.push({ title: n.title, url: n.url });
      lines.push("[" + n.stage + "](" + n.url + ")　" + (recap === n.summary ? n.title : n.summary));
    }
  }
  if (!selected.length && !asksTime) lines.push(noRecord);
  if (overview) lines.push(asksTime && selected.length ? lesson.meaning + "\n\n" + lesson.watch + lesson.impact : lessonText);
  lines.push("查看[本站市场日历](" + calendar.url + ")");
  return { summary: lines.join("\n\n"), data: { id, lesson, overview, events: selected, from: windows[0][0], to: windows.at(-1)![1] },
    sources: sources.filter((s, i) => sources.findIndex(v => v.url === s.url) === i),
    warnings: [...new Set(frames.flatMap(f => f.warnings))] };
}
