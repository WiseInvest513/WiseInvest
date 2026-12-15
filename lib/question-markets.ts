import { calendarEvents } from "./calendar-events";
import { getMarketDayPath, MARKET_CALENDAR_PATH } from "./market-calendar";
import { macroHref, earningsHref } from "./market-day-context";
import { archivedReleases } from "./market-releases";
import { marketStories, noteTime, stages } from "./market-notes";
import { financials, indicators, indicatorSlug, storySubjects } from "./market-subjects";

export function questionMarketLinks(slug: string) {
  const indicator = indicators.get(slug);
  if (!indicator && !financials.has(slug)) return;
  const stories = marketStories.filter(story => storySubjects(story).includes(slug)).slice(0,2);
  const records = stories.map(({ lead, latest, href }) => ({
    href, date: noteTime(latest, true).slice(0,10), title: lead.title, kind: "手记 · " + stages[latest.stage],
  }));
  if (indicator && records.length < 2) {
    const past = archivedReleases.find(item => item.topic === indicator && !stories.some(story => story.event.date === item.date));
    if (past) records.push({ date: past.date, title: past.title, kind: "往期数据", href: getMarketDayPath(past.date) });
  }

  // Show the actual date on static pages, even if a release moves or a
  // scheduled report does not yet have a verified result.
  const date = indicator
    ? calendarEvents.filter(event => indicatorSlug(event) === slug).map(event => event.date).sort().at(-1)
    : stories[0]?.event.date;
  const calendar = date && !records.some(r => r.href === getMarketDayPath(date))
    ? { title: date + " 当日日程", href: getMarketDayPath(date), date }
    : { title: "市场关注日历", href: MARKET_CALENDAR_PATH, date: undefined };
  return {
    records, calendar, storyHref: stories[0]?.href,
    tool: indicator
      ? { title:"WiseTicks 宏观数据", hint:"在「指标与趋势」中选择 " + indicator, href:macroHref }
      : { title:"WiseTicks 财报周历", hint:"按公司查看财报披露时间", href:earningsHref },
  };
}
