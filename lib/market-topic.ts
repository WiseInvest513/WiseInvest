import type { CalendarEvent } from "@/lib/calendar-events";

export type HistoryTopic = "CPI" | "PPI" | "PCE" | "美联储" | "美股财报" | "其他事件";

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
