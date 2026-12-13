import type { CalendarEvent } from "@/lib/calendar-events";
import { getMarketDayEvents, marketDays } from "@/lib/market-calendar";
import { marketReleases, type MarketRelease } from "@/lib/market-releases";

type HistoryTopic = MarketRelease["topic"] | "其他事件";

// Match the subject of the announcement. A reference to PCE in a PPI
// description, or a regional Fed manufacturing survey, is a different event.
export function historyTopic({ category, title }: CalendarEvent): HistoryTopic {
  if (category === "美股财报") return category;
  if (category === "宏观" && /联储|FOMC|Federal Reserve/i.test(title)) return "美联储";
  if (category === "经济数据") {
    if (/CPI|消费者价格指数|消费物价指数/i.test(title)) return "CPI";
    if (/PPI|生产者价格指数/i.test(title)) return "PPI";
    if (/PCE|个人消费支出价格指数/i.test(title)) return "PCE";
  }
  return "其他事件";
}

// Connect like-for-like releases only. A Fed speech or another company's earnings
// would not be a useful comparison with this month's inflation indicator.
export function previousPriceReport(event: CalendarEvent) {
  const topic = historyTopic(event);
  if (topic !== "CPI" && topic !== "PPI" && topic !== "PCE") return;
  return earlierPriceReport(topic, event.date);
}

export function earlierPriceReport(topic: "CPI" | "PPI" | "PCE", before: string) {
  for (const date of marketDays) {
    if (date >= before) continue;
    const previous = getMarketDayEvents(date).find(item => historyTopic(item) === topic);
    if (!previous) continue;
    const release = marketReleases.find(item => item.date === date && item.topic === topic);
    return { date, title: release?.title ?? previous.title, monthly: release?.monthly };
  }
}

export function getMarketHistory(today: string) {
  const days = marketDays.filter(day => day < today);
  const byTopic: Record<HistoryTopic, CalendarEvent[]> = {
    CPI: [], PPI: [], PCE: [], 美联储: [], 美股财报: [], 其他事件: [],
  };
  let total = 0;
  for (const day of days) {
    const events = getMarketDayEvents(day);
    total += events.length;
    for (const event of events) byTopic[historyTopic(event)].push(event);
  }

  const topics = (Object.keys(byTopic) as HistoryTopic[]).flatMap(topic => {
    const events = byTopic[topic];
    if (!events.length) return [];
    const dates = new Set(events.map(event => event.date));
    const release = marketReleases.find(item => item.topic === topic && dates.has(item.date));
    return [{ topic, events, dates: [...dates], release }];
  });
  return { total, days, topics };
}
