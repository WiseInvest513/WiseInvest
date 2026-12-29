import type { CalendarEvent } from "./calendar-events";
import { shiftMonthKey } from "./calendar-dates";
import { marketReleases } from "./market-releases";

const series = {
  cpi: [["CPIAUCSL", "CPI 环比"], ["CPILFESL", "核心 CPI 环比"], ["CPIAUCNS", "CPI 同比"], ["CPILFENS", "核心 CPI 同比"]],
  ppi: [["PPIFIS", "最终需求 PPI 环比"]],
  pce: [["PCEPI_MOM", "PCE 环比"], ["PCEPILFE_MOM", "核心 PCE 环比"], ["PCEPI", "PCE 同比"], ["PCEPILFE", "核心 PCE 同比"]],
  jobs: [["PAYEMS", "新增非农就业"], ["UNRATE", "失业率"]],
  gdp: [["", "实际 GDP 年化环比"]],
} as const;
type Metric = keyof typeof series;
type Point = { period: string; value: number };
type Reading = Point & { id: string; unit: string; method?: string; frequency?: string; history?: Point[]; fetched_at?: string };
type Figure = { value: number; unit: string };
type Retained = { recorded_at: string; at: string; basis: string; referencePeriod: string; consensus: Figure };
type OfficialEvent = { metric: string; source: string; confirmation: string; title: string; at: string; referencePeriod: string };
type Release = {
  basis?: string; consensus_recorded_at?: string; pre_release_history?: Retained[];
  metric: string; name: string; country: string; at: string; basis_status: string;
  consensus_timing?: string; fetched_at: string; referencePeriod?: string;
  previous?: Figure; consensus?: Figure; actual?: Figure;
};
export interface MacroSnapshot {
  updated_at?: string;
  data?: { metrics?: Partial<Record<Metric, { readings: Reading[] }>>; events?: OfficialEvent[]; releases?: Release[] };
}

export function comparisonFor(event: CalendarEvent) {
  const title = event.title.replace(/\s/g, "");
  const at = Date.parse(event.date + "T" + event.time + ":00+08:00");
  if (event.category !== "经济数据" || !Number.isFinite(at)) return null;
  const month = title.match(/^美国(1[0-2]|[1-9])月(.*)$/);
  const quarter = title.match(/^美国(?:第([一二三四])季度|Q([1-4]))GDP/);
  const q = quarter && (Number(quarter[2]) || "一二三四".indexOf(quarter[1]) + 1);
  const metric: Metric | null = q ? "gdp" : !month ? null
    : month[2].startsWith("CPI") ? "cpi" : month[2].startsWith("PPI") ? "ppi"
    : /^(PCE|个人收入与支出.*PCE)/.test(month[2]) ? "pce"
    : /^非农就业/.test(month[2]) ? "jobs" : null;
  if (!metric) return null;
  const m = q ? q * 3 : Number(month?.[1]);
  const year = Number(event.date.slice(0, 4)) - Number(m > Number(event.date.slice(5, 7)));
  const period = year + "-" + String(m).padStart(2, "0");
  const label = q ? year + " 年第 " + q + " 季度" : year + " 年 " + m + " 月";
  return { event, at, metric, period, label, q };
}

type Schedule = NonNullable<ReturnType<typeof comparisonFor>>;
const calendarUrl = "https://www.nasdaq.com/market-activity/economic-calendar";
const monthlyLabel = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" });

function matchesPeriod(reference: string | undefined, { q, period }: Schedule) {
  if (!reference) return false;
  const [year, month] = period.split("-");
  if (q) return new RegExp("\\b" + q + "(st|nd|rd|th) Quarter " + year + "\\b", "i").test(reference);
  return [period, year + "年" + Number(month) + "月", monthlyLabel.format(new Date(period + "-01"))].includes(reference);
}

const beijing = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

// Values at first publication, keyed by the BEA report already cited in the archive.
// Overall MoM comes from the corresponding confirmed market release itself.
const beaFigures: Record<string, Record<string, number>> = {
  "https://www.bea.gov/news/2026/personal-income-and-outlays-october-2026":
    { PCEPILFE_MOM: 0.3, PCEPI: 3.8, PCEPILFE: 3.3 },
  "https://www.bea.gov/news/2026/personal-income-and-outlays-november-2026":
    { PCEPILFE_MOM: 0.2, PCEPI: 3.8, PCEPILFE: 3.4 },
};

function pceReading(r: Reading, id: string) {
  return r?.id === id && r.unit === "%" && r.frequency === "Monthly"
    && r.method === (id.endsWith("_MOM") ? "mom" : "yoy");
}

export function pceHistory(schedule: Schedule, snapshot?: MacroSnapshot, now = Date.now()) {
  const readings = snapshot?.data?.metrics?.pce?.readings;
  if (schedule.metric !== "pce" || !Array.isArray(readings)) return [];
  const series = ["PCEPI", "PCEPILFE"].map(id => {
    const reading = readings.find(r => pceReading(r, id));
    const points = new Map<string, number>();
    const stamp = Date.parse(reading?.fetched_at ?? "");
    if (!reading || !Number.isFinite(stamp) || stamp > now) return points;
    for (const point of [...(Array.isArray(reading.history) ? reading.history : []), reading]) {
      if (point?.period === schedule.period + "-01" && stamp < schedule.at) continue;
      if (Number.isFinite(point?.value)) points.set(point.period, point.value);
    }
    return points;
  });
  const points = [];
  for (let offset = now < schedule.at ? -1 : 0; offset >= -12; offset--) {
    const month = shiftMonthKey(schedule.period, offset);
    const [overall, core] = series.map(values => values.get(month + "-01"));
    if (overall === undefined || core === undefined) {
      if (points.length) break; // never draw through a missing month
      continue;
    }
    points.unshift({ month, overall, core });
  }
  return points.length >= 3 ? points : [];
}

export function pceBrief(events: CalendarEvent[], now = Date.now()) {
  const schedule = events.map(comparisonFor).find(s => s?.metric === "pce");
  if (!schedule) return;
  const { rows, released } = compareRelease(schedule, undefined, now);
  const gdp = events.map(comparisonFor).find(s => s?.metric === "gdp");
  const month = Number(schedule.period.slice(5)) + " 月";
  const headline = "美国 " + month + " PCE、核心 PCE" + (gdp ? " 与 Q" + gdp.q + " GDP" : "");
  const description = released && rows.every(r => r.actual)
    ? `美国 ${schedule.label} PCE 和核心 PCE 环比分别为 ${rows[0].actual}、${rows[1].actual}，同比分别为 ${rows[2].actual}、${rows[3].actual}。查看前值、同比趋势及美国经济分析局原文。`
    : `北京时间 ${schedule.event.date} ${schedule.event.time} 公布美国 ${schedule.label} PCE 物价指数。查看整体与核心 PCE 的前值、同比趋势和当日日程。`;
  return { headline, description };
}

function timestamp(value?: string) {
  return typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value)
    ? Date.parse(value) : NaN;
}

function estimateRound(title: string) {
  if (/首次估计|初值/.test(title)) return 1;
  if (/第二次估计/.test(title)) return 2;
  if (/第三次估计|终值/.test(title)) return 3;
}

function forecast(report: Release, schedule: Schedule, events: OfficialEvent[] | undefined, now: number) {
  const { at, metric, event } = schedule;
  if (metric === "gdp") {
    if (report.basis !== "季调 · 年化环比；轮次以原文为准") return;
    const round = estimateRound(event.title);
    const official = Array.isArray(events) && events.find(e => e?.metric === "gdp" && e.source === "BEA" &&
      e.confirmation === "confirmed" && timestamp(e.at) === at && e.referencePeriod === report.referencePeriod);
    if (!round || !official || estimateRound(official.title) !== round) return;
  } else if (report.basis !== (report.name === "Nonfarm Payrolls" ? "季调 · 月度新增人数" : "季调 · 劳动力占比")) return;

  // A supplied history is authoritative, even when empty. Never fall through
  // to a post-release value on a malformed or rejected history.
  const rows = report.pre_release_history === undefined
    ? report.consensus_timing === "pre_release" ? [{
        at: report.at, basis: report.basis, referencePeriod: report.referencePeriod, consensus: report.consensus,
        recorded_at: report.consensus_recorded_at ?? (report.actual == null ? report.fetched_at : undefined),
      }] : []
    : Array.isArray(report.pre_release_history) ? report.pre_release_history : [];
  let latest: { stamp: number; value: Figure } | undefined;
  for (const row of rows) {
    if (!row || timestamp(row.at) !== at || row.basis !== report.basis || row.referencePeriod !== report.referencePeriod) continue;
    const stamp = timestamp(row.recorded_at);
    const value = row.consensus;
    if (!value || !Number.isFinite(value.value) || !(stamp < at && stamp <= now)) continue;
    if (report.name === "Nonfarm Payrolls" ? !["K","M"].includes(value.unit) : value.unit !== "%") continue;
    if (!latest || stamp > latest.stamp) latest = { stamp, value };
  }
  return latest;
}

export function compareRelease(schedule: Schedule, snapshot?: MacroSnapshot, now = Date.now()) {
  const { event, at, metric, period, q } = schedule;
  const released = now >= at;
  const sources = new Map<string, string>();
  const readings = snapshot?.data?.metrics?.[metric]?.readings;
  const releases = snapshot?.data?.releases;
  const previousPeriod = shiftMonthKey(period, -1);
  const issue = (p: string) => marketReleases.find(item => item.topic === metric.toUpperCase()
    && item.monthly?.period === p && (p === period ? item.date === event.date : item.date < event.date));
  const updated = Date.parse(snapshot?.updated_at ?? "");
  const sourceDates: number[] = [];
  const rows = series[metric].map(([id, label]) => {
    const unit = id === "PAYEMS" ? "万人" : "%";
    const display = (value: number) => value.toFixed(1).replace(/^-0\.0$/, "0.0") + unit;
    const reading = id && Array.isArray(readings) ? readings.find(r => metric === "pce" ? pceReading(r, id) : r?.id === id && r.unit === unit) : undefined;
    const fetched = Date.parse(reading?.fetched_at ?? "");
    const observed = (p: string) => {
      if (metric === "pce") {
        const result = issue(p);
        const value = result && beaFigures[result.url]?.[id];
        if (result && value !== undefined) {
          sources.set(result.url, result.source + " " + p);
          return display(value);
        }
      }
      if (label.endsWith("环比") && !label.startsWith("核心")) {
        const result = issue(p);
        if (result?.monthly && Number.isFinite(result.monthly.change)) {
          sources.set(result.url, result.source + " " + p);
          return display(result.monthly.change);
        }
      }
      if (!reading || !Number.isFinite(fetched) || fetched > now || (p === period && fetched < at)) return;
      const date = p + "-01";
      const point = reading.period === date ? reading : Array.isArray(reading.history)
        ? reading.history.find(item => item?.period === date) : undefined;
      if (point && Number.isFinite(point.value)) {
        const seriesId = id.replace(/_MOM$/, "");
        sources.set("https://fred.stlouisfed.org/series/" + seriesId, "FRED · " + seriesId);
        sourceDates.push(fetched);
        return display(point.value);
      }
    };
    // The calendar's price rows do not identify YoY vs MoM. Never assign by name alone.
    const name = metric === "gdp" ? "GDP" : id === "PAYEMS" ? "Nonfarm Payrolls" : id === "UNRATE" ? "Unemployment Rate" : null;
    const report = name && Array.isArray(releases) ? releases.find(r => r?.name === name && r.metric === metric &&
      r.country === "US" && r.basis_status === "identified" && timestamp(r.at) === at &&
      matchesPeriod(r.referencePeriod, schedule)) : undefined;
    const stamp = timestamp(report?.fetched_at);
    const figure = (v?: Figure, recorded = stamp) => {
      if (!v || !Number.isFinite(v.value) || !Number.isFinite(recorded) || recorded > now) return;
      const value = unit === "万人" && v.unit === "K" ? v.value / 10
        : unit === "万人" && v.unit === "M" ? v.value * 100 : v.unit === unit ? v.value : undefined;
      if (value === undefined) return;
      sources.set(calendarUrl, "Nasdaq 经济日历");
      sourceDates.push(recorded);
      return display(value);
    };
    const verified = report && forecast(report, schedule, snapshot?.data?.events, now);
    const consensus = verified ? figure(verified.value, verified.stamp) : undefined;
    const consensusAt = verified ? beijing.format(verified.stamp) : undefined;
    // BEA 26–56 explicitly compares the third estimate with the second estimate.
    // Neither the first nor the second release should inherit these figures.
    if (released && metric === "gdp" && period === "2026-09" && q === 3 &&
        at === Date.parse("2026-12-23T21:30:00+08:00") &&
        /^美国(?:第三季度|Q3)GDP第三次估计(?:及企业利润修订)?$/.test(event.title.replace(/\s/g, ""))) {
      sources.set("https://www.bea.gov/news/2026/gdp-third-estimate-industries-corporate-profits-state-gdp-and-state-personal-income-3rd",
        "BEA · 2026 年第三季度 GDP 第三次估计");
      return { label, previous: display(4.3), consensus, consensusAt, actual: display(4.3) };
    }
    const previous = observed(previousPeriod) ?? figure(report?.previous);
    const actual = released ? observed(period) ?? (stamp >= at ? figure(report?.actual) : undefined) : undefined;
    return { label, previous, consensus, consensusAt, actual };
  });
  const lastUpdate = sourceDates.length ? Math.max(...sourceDates) : updated;
  return { ...schedule, rows, sources: Array.from(sources), released,
    snapshotTime: Number.isFinite(lastUpdate) && lastUpdate <= now ? beijing.format(lastUpdate) : null };
}
