import {
  addDaysToDateKey,
  calendarEvents,
  getBeijingTodayKey,
  getDateKeyWeekday,
  sortCalendarEvents,
  type CalendarEvent,
  type CalendarEventCategory,
} from "@/lib/calendar-events";

export const MARKET_CALENDAR_PATH = "/market-calendar";
export const MARKET_CALENDAR_VIP_URL = "https://vip.wise-invest.org/daily";
export const MARKET_DAILY_PATH = "/daily";

export interface MarketCalendarWeek {
  start: string;
  end: string;
  events: CalendarEvent[];
  focus: CalendarEvent[];
  counts: Record<CalendarEventCategory, number>;
}

export function getMarketCalendarWeekPath(start: string) {
  return `${MARKET_CALENDAR_PATH}/${start}`;
}

export function getMarketDaySlug(date: string) {
  const topic = byDay.get(date)?.find(event => event.dailyTopic)?.dailyTopic;
  if (!topic) throw new Error(`未找到 ${date} 的日报主题`);
  return `${topic}-${date}`;
}

export function getMarketDayPath(date: string) {
  return `${MARKET_DAILY_PATH}/${getMarketDaySlug(date)}`;
}

export function getMarketCalendarWeekStart(date: string) {
  const daysSinceMonday = (getDateKeyWeekday(date) + 6) % 7;
  return addDaysToDateKey(date, -daysSinceMonday);
}

const byStart = new Map<string, MarketCalendarWeek>();
const byDay = new Map<string, CalendarEvent[]>();
const events = sortCalendarEvents(calendarEvents);

for (const event of events) {
  const day = byDay.get(event.date);
  if (day) day.push(event);
  else byDay.set(event.date, [event]);

  const start = getMarketCalendarWeekStart(event.date);
  let week = byStart.get(start);
  if (!week) {
    week = {
      start,
      end: addDaysToDateKey(start, 6),
      events: [],
      focus: [],
      counts: { 宏观: 0, 经济数据: 0, 美股财报: 0 },
    };
    byStart.set(start, week);
  }
  week.events.push(event);
  week.counts[event.category] += 1;
  if (event.impact === "high") week.focus.push(event);
}

// The event stream is chronological, so insertion order follows the week dates.
const weeks = [...byStart.values()].reverse();
export const marketDays = [...byDay.keys()].reverse();
const dayBySlug = new Map(marketDays.map(date => [getMarketDaySlug(date), date]));

export function getMarketDayForSlug(slug: string) {
  return dayBySlug.get(slug);
}

export function getMarketDayEvents(date: string) {
  return byDay.get(date) ?? [];
}

export function getMarketDaySpotlight(today: string) {
  const todayEvents = getMarketDayEvents(today);
  const highlight = todayEvents.find(event => event.impact === "high") ?? todayEvents[0]
    ?? events.find(event => event.date > today && event.impact === "high")
    ?? events.find(event => event.date > today);
  return { todayEvents, highlight };
}

export function getMarketEventLabel(event: CalendarEvent) {
  if (event.category === "美股财报") {
    const company = event.title.split(/[（(]/)[0].replace(/财报$/, "").trim();
    const ticker = event.title.match(/[（(]([A-Z.]+)[）)]/)?.[1];
    return company.length > 8 && ticker ? ticker : company;
  }
  return event.title.replace(/^美国(?:\d{1,2}月)?/, "");
}

export function getDayPriorities(day: CalendarEvent[]) {
  const ranks = { high: 0, medium: 1, low: 2 };
  return [...day].sort((a, b) => ranks[a.impact] - ranks[b.impact]);
}

// Only the two titles shown in each cell travel to the interactive month grid.
export const marketDayPreviews = Object.fromEntries(marketDays.map(date => {
  const day = getMarketDayEvents(date);
  const items = getDayPriorities(day).slice(0, 2).map(event => ({
    label: getMarketEventLabel(event),
    category: event.category,
    high: event.impact === "high",
  }));
  return [date, { href: getMarketDayPath(date), count: day.length, items }];
}));

export function getMarketCalendar(today = getBeijingTodayKey()) {
  const currentStart = getMarketCalendarWeekStart(today);
  const weekday = getDateKeyWeekday(today);
  const nextWeek = byStart.get(addDaysToDateKey(currentStart, 7));
  const weekendPreview = weekday === 6 || weekday === 0 ? nextWeek : undefined;
  const featuredWeek = weekendPreview ?? byStart.get(currentStart) ??
    weeks.findLast(week => week.start > currentStart) ?? weeks[0];

  return {
    today,
    weeks,
    featuredWeek,
    coverage: {
      firstDate: events[0]?.date,
      lastDate: events.at(-1)?.date,
      eventCount: events.length,
      weekCount: weeks.length,
    },
  };
}
