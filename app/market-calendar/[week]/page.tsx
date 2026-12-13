import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { siteConfig } from "@/lib/config";
import { getMarketCalendar, getMarketCalendarWeekPath } from "@/lib/market-calendar";
import { CalendarContent, weekDateLabel } from "../calendar-content";

type WeekPageProps = { params: Promise<{ week: string }> };

export const revalidate = 900;
export const dynamicParams = false;

export function generateStaticParams() {
  return getMarketCalendar().weeks.map(({ start }) => ({ week: start }));
}

export async function generateMetadata({ params }: WeekPageProps): Promise<Metadata> {
  const { week: weekStart } = await params;
  const week = getMarketCalendar().weeks.find(({ start }) => start === weekStart);
  if (!week) notFound();

  const date = weekDateLabel(week, true);
  const title = `${date}市场周历｜美股财报与经济日程 · Wise Invest`;
  const overview = `按北京时间查看 ${date}的 ${week.events.length} 项宏观事件、经济数据与美股财报。`;
  const focusTitle = week.focus[0]?.title;
  const description = focusTitle ? `${overview}包括${focusTitle}等重点。` : overview;
  const url = siteConfig.url(getMarketCalendarWeekPath(week.start));

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", title, description, url, locale: "zh_CN", siteName: siteConfig.name },
  };
}

export default async function MarketCalendarWeekPage({ params }: WeekPageProps) {
  const { week: weekStart } = await params;
  const calendar = getMarketCalendar();
  const week = calendar.weeks.find(({ start }) => start === weekStart);
  if (!week) notFound();
  return <CalendarContent calendar={calendar} week={week} archive />;
}
