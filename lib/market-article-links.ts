import { getDayPriorities, getMarketDayEvents, getMarketDayPath, marketDays } from "@/lib/market-calendar";
import { getDailyContext } from "@/lib/market-day-context";
import { marketStories } from "@/lib/market-notes";

// Build the reverse links from the same editorial choices as the daily sidebar.
// Only the few matching URLs and labels go to the article reader.
const byArticle = new Map<string, Map<string, { title: string; href: string }>>();

function add(id: string, subject: string, date: string, post?: { title: string; href: string }) {
  const links = byArticle.get(id) ?? new Map();
  if (links.has(subject) || links.size >= 3) return;
  links.set(subject, post ?? {
    title: "市场日报 · " + date.slice(5).replace("-", "/") + " " + subject,
    href: getMarketDayPath(date),
  });
  byArticle.set(id, links);
}

// Link to the specific short post first. The rest of the slots can point to day schedules.
for (const { event, lead, href } of marketStories) {
  const { macro, earnings } = getDailyContext([event]);
  const post = { title: "Daily · " + lead.title, href };
  if (earnings) add(earnings.reading.id, earnings.subject + "财报", event.date, post);
  if (macro) add(macro.reading.id, macro.prices[0]?.code ?? macro.heading, event.date, post);
}

for (const date of marketDays) {
  const { macro, earnings } = getDailyContext(getDayPriorities(getMarketDayEvents(date)));
  if (macro?.prices.length) add(macro.reading.id, macro.prices[0].code, date);
  if (macro?.tradingHours) add(macro.reading.id, "美股交易时间", date);
  if (earnings) add(earnings.reading.id, earnings.subject + "财报", date);
}

export function getArticleMarketLinks(id: string) {
  const links = byArticle.get(id);
  return links ? Array.from(links.values()) : undefined;
}
