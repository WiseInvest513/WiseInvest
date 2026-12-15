import type { CalendarEvent } from "@/lib/calendar-events";
import { getMarketDayEvents, marketDays } from "@/lib/market-calendar";
import { marketReleases } from "@/lib/market-releases";
import { historyTopic, type HistoryTopic } from "@/lib/market-topic";
export { historyTopic };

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
