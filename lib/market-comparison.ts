import type { CalendarEvent } from "./calendar-events";
import { shiftMonthKey } from "./calendar-dates";
import { marketReleases } from "./market-releases";

const series = {
  cpi: [["CPIAUCSL", "CPI 环比"], ["CPILFESL", "核心 CPI 环比"], ["CPIAUCNS", "CPI 同比"], ["CPILFENS", "核心 CPI 同比"]],
  ppi: [["PPIFIS", "最终需求 PPI 环比"]],
  pce: [["", "PCE 环比"], ["PCEPI", "PCE 同比"], ["PCEPILFE", "核心 PCE 同比"]],
  jobs: [["PAYEMS", "新增非农就业"], ["UNRATE", "失业率"]],
  gdp: [["", "实际 GDP 年化环比"]],
} as const;
type Metric = keyof typeof series;
type Point = { period: string; value: number };
type Reading = Point & { id: string; unit: string; history?: Point[]; fetched_at?: string };
type Figure = { value: number; unit: string };
type Release = {
  metric: string; name: string; country: string; at: string; basis_status: string;
  consensus_timing?: string; fetched_at: string; referencePeriod?: string;
  previous?: Figure; consensus?: Figure; actual?: Figure;
};
export interface MacroSnapshot {
  updated_at?: string;
  data?: { metrics?: Partial<Record<Metric, { readings: Reading[] }>>; releases?: Release[] };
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
    const reading = id && Array.isArray(readings) ? readings.find(r => r?.id === id && r.unit === unit) : undefined;
    const fetched = Date.parse(reading?.fetched_at ?? "");
    const observed = (p: string) => {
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
        sources.set("https://fred.stlouisfed.org/series/" + id, "FRED · " + id);
        sourceDates.push(fetched);
        return display(point.value);
      }
    };
    // The calendar's price rows do not identify YoY vs MoM. Never assign by name alone.
    const name = metric === "gdp" ? "GDP" : id === "PAYEMS" ? "Nonfarm Payrolls" : id === "UNRATE" ? "Unemployment Rate" : null;
    const report = name && Array.isArray(releases) ? releases.find(r => r?.name === name && r.metric === metric &&
      r.country === "US" && r.basis_status === "identified" && Date.parse(r.at) === at &&
      matchesPeriod(r.referencePeriod, schedule)) : undefined;
    const stamp = Date.parse(report?.fetched_at ?? "");
    const figure = (v?: Figure) => {
      if (!v || !Number.isFinite(v.value) || !Number.isFinite(stamp) || stamp > now) return;
      const value = unit === "万人" && v.unit === "K" ? v.value / 10 : v.unit === unit ? v.value : undefined;
      if (value === undefined) return;
      sources.set(calendarUrl, "Nasdaq 经济日历");
      sourceDates.push(stamp);
      return display(value);
    };
    const previous = observed(previousPeriod) ?? figure(report?.previous);
    const consensus = report?.consensus_timing === "pre_release" && stamp < at ? figure(report.consensus) : undefined;
    const actual = released ? observed(period) ?? (stamp >= at ? figure(report?.actual) : undefined) : undefined;
    return { label, previous, consensus, actual };
  });
  const lastUpdate = sourceDates.length ? Math.max(...sourceDates) : updated;
  return { ...schedule, rows, sources: Array.from(sources), released,
    snapshotTime: Number.isFinite(lastUpdate) && lastUpdate <= now ? beijing.format(lastUpdate) : null };
}
