import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronRight, Clock3, Flame } from "lucide-react";
import { addDaysToDateKey, getDateKeyWeekday } from "@/lib/calendar-events";
import { getEventStory } from "@/lib/market-notes";
import {
  getDayPriorities,
  getMarketCalendar,
  getMarketCalendarWeekPath,
  getMarketDayEvents,
  getMarketDayPath,
  getMarketDaySpotlight,
  MARKET_CALENDAR_PATH,
  type MarketCalendarWeek,
} from "@/lib/market-calendar";
import styles from "./home-weekly-market.module.css";

const categories = [
  { name: "宏观", tone: "macro" },
  { name: "经济数据", tone: "data" },
  { name: "美股财报", tone: "earnings" },
] as const;
const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

function monthDay(date: string) {
  return date.slice(5).replace("-", "/");
}

function weekLabel(week: MarketCalendarWeek, today: string) {
  if (week.end < today) return "往期日程";
  if (week.start <= today) return "本周日程";
  return week.start <= addDaysToDateKey(today, 7) ? "下周日程" : "后续日程";
}

type DaySpotlight = ReturnType<typeof getMarketDaySpotlight>;

function TodaySpotlight({ today, spotlight }: { today: string; spotlight: DaySpotlight }) {
  const { todayEvents, highlight } = spotlight;
  const dateCard = (
    <time dateTime={today} className={styles.dateCard}>
      <span>{Number(today.slice(5, 7))} 月</span>
      <strong>{today.slice(-2)}</strong>
    </time>
  );
  if (!highlight) {
    return <div className={styles.today}>{dateCard}<strong>今天暂无收录的市场事件</strong></div>;
  }

  const label = todayEvents.length
    ? `今日关注 · 共 ${todayEvents.length} 项`
    : `今日暂无收录 · 下一项${highlight.impact === "high" ? "重点" : "日程"}`;
  return (
    <Link className={styles.today} href={getEventStory(highlight)?.href ?? getMarketDayPath(highlight.date)} prefetch={false}>
      {dateCard}
      <div className={styles.spotlight}>
        <span>{label}</span>
        <h3>{highlight.title}</h3>
        <div>
          <Clock3 size={14} aria-hidden="true" />
          <time dateTime={highlight.date}>
            {monthDay(highlight.date)} 周{"日一二三四五六"[getDateKeyWeekday(highlight.date)]} {highlight.time}
          </time>
          {highlight.time.includes(":") && <span>北京时间</span>}
        </div>
      </div>
      <ChevronRight size={20} aria-hidden="true" />
    </Link>
  );
}

function WeekStrip({ week, today }: { week: MarketCalendarWeek; today: string }) {
  return (
    <div className={styles.weekStrip}>
      {weekdays.map((weekday, index) => {
        const date = addDaysToDateKey(week.start, index);
        const events = getMarketDayEvents(date);
        const content = (
          <>
            <span>{weekday}</span>
            <time dateTime={date}>{date.slice(-2)}</time>
            <div className={styles.markers} aria-hidden="true">
              {categories.map(({ name, tone }) => events.some(event => event.category === name) && (
                <i key={name} data-market-tone={tone} />
              ))}
            </div>
          </>
        );
        return events.length ? (
          <Link
            key={date}
            href={getMarketDayPath(date)}
            prefetch={false}
            aria-current={date === today ? "date" : undefined}
            aria-label={`${monthDay(date)} ${weekday}，查看 ${events.length} 项日程`}
            data-list-lift="tile"
          >
            {content}
          </Link>
        ) : (
          <div key={date} aria-current={date === today ? "date" : undefined}>{content}</div>
        );
      })}
    </div>
  );
}

function WeekPreview({ week, today, spotlight }: { week: MarketCalendarWeek; today: string; spotlight: DaySpotlight }) {
  const weekPath = getMarketCalendarWeekPath(week.start);
  const remaining = week.events.filter(event => event.id !== spotlight.highlight?.id);
  const upcoming = remaining.filter(event => event.date >= today);
  const candidates = upcoming.length ? upcoming : remaining;
  const priorities = getDayPriorities(candidates).slice(0, 4);
  const rows = candidates.filter(event => priorities.includes(event));
  return (
    <div className={styles.week}>
      <div className={styles.weekHeader}>
        <h3>{weekLabel(week, today)}</h3>
        <Link href={weekPath}>{monthDay(week.start)} – {monthDay(week.end)}</Link>
        {week.focus.length > 0 && (
          <span className={styles.highCount}><Flame size={14} aria-hidden="true" />{week.focus.length} 项重点</span>
        )}
      </div>
      <WeekStrip week={week} today={today} />
      <ul className={styles.legend}>
        {categories.map(({ name, tone }) => (
          <li key={name}>
            <i data-market-tone={tone} aria-hidden="true" />
            {name} <strong>{week.counts[name]}</strong>
          </li>
        ))}
      </ul>
      <ul className={styles.focus}>
        {rows.map(event => (
          <li key={event.id}>
            <Link href={getEventStory(event)?.href ?? getMarketDayPath(event.date)} prefetch={false} data-list-lift="row">
              <time dateTime={event.date}>{monthDay(event.date)} <span>{event.time}</span></time>
              <strong>{event.title}</strong>
              <ChevronRight size={14} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <Link className={styles.cardLink} href={weekPath}>
        查看本期全部 {week.events.length} 项日程 <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </div>
  );
}

export function HomeWeeklyMarket() {
  const { featuredWeek, today } = getMarketCalendar();
  const spotlight = getMarketDaySpotlight(today);
  return (
    <section aria-labelledby="home-weekly-market" className={styles.section}>
      <header className={styles.header}>
        <h2 id="home-weekly-market">
          <Link href={MARKET_CALENDAR_PATH}>
            <span data-site-tile="" data-sample-tone="blue"><CalendarDays aria-hidden="true" /></span>
            市场关注日历
          </Link>
        </h2>
        <Link className={styles.headingLink} href={MARKET_CALENDAR_PATH}>打开日历 <ArrowRight size={14} aria-hidden="true" /></Link>
      </header>
      <div className={styles.panel}>
        <TodaySpotlight today={today} spotlight={spotlight} />
        {featuredWeek && <WeekPreview week={featuredWeek} today={today} spotlight={spotlight} />}
      </div>
    </section>
  );
}
