import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";
import { getMarketCalendar, MARKET_CALENDAR_PATH } from "@/lib/market-calendar";
import { CalendarContent } from "./calendar-content";

const title = "市场关注日历｜本周宏观事件、经济数据与美股财报 · Wise Invest";
const description = "按北京时间查看今日要闻、本周与下周市场日程。点选月历中的日期阅读市场日报，回顾美国 CPI、PPI、PCE、美联储决议和美股财报的公布结果与原始来源。";
const url = siteConfig.url(MARKET_CALENDAR_PATH);

export const revalidate = 900;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { type: "website", title, description, url, locale: "zh_CN", siteName: siteConfig.name },
};

export default function MarketCalendarPage() {
  const calendar = getMarketCalendar();
  return <CalendarContent calendar={calendar} week={calendar.featuredWeek} />;
}
