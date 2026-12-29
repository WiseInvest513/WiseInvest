import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Crown, Radio, Star } from "lucide-react";
import { addDaysToDateKey, type CalendarEvent } from "@/lib/calendar-events";
import {
  getMarketCalendar, MARKET_CALENDAR_PATH, getMarketCalendarWeekPath, getMarketDayEvents, getDayPriorities,
  getMarketDayPath, getMarketDaySpotlight, getMarketEventLabel, marketDays, marketDayPreviews,
  MARKET_CALENDAR_VIP_URL, type MarketCalendarWeek,
} from "@/lib/market-calendar";
import { wiseDestinations } from "@/lib/wise-sites";
import { CalendarGrid } from "./calendar-grid";
import { MarketSwitch } from "../market-switch";
import { StoryList } from "../daily/story-list";
import { getEventStory } from "@/lib/market-notes";
import { WeekActions } from "./week-actions";
import { MarketHistory } from "./market-history";
import { EventList, shortDate, weekday } from "./event-list";
import styles from "./market-calendar.module.css";

const categories = [
  { name: "经济数据", color: "var(--data)" },
  { name: "宏观", color: "var(--macro)" },
  { name: "美股财报", color: "var(--earnings)" },
] as const;

type Calendar = ReturnType<typeof getMarketCalendar>;

export function weekDateLabel(week: MarketCalendarWeek, includeYear = false) {
  const monthDay = (date: string) => Number(date.slice(5, 7)) + "月" + Number(date.slice(-2)) + "日";
  const start = (includeYear ? week.start.slice(0, 4) + "年" : "") + monthDay(week.start);
  const end = (week.start.slice(0, 4) === week.end.slice(0, 4) ? "" : week.end.slice(0, 4) + "年") + monthDay(week.end);
  return start + "至" + end;
}

function weekStatus(week: MarketCalendarWeek, today: string) {
  if (week.end < today) return "历史周历";
  if (week.start <= today) return "本周日程";
  return week.start <= addDaysToDateKey(today, 7) ? "下周预览" : "后续日程";
}

function TodayBrief({ today }: { today: string }) {
  const { todayEvents, highlight } = getMarketDaySpotlight(today);
  const focusCount = todayEvents.filter(event => event.impact === "high").length;
  const lastRecord = marketDays[0];
  const event = highlight ?? getDayPriorities(getMarketDayEvents(lastRecord))[0];
  const date = event.date;
  const todayLabel = todayEvents.length
    ? `今日 ${todayEvents.length} 项 · ${focusCount} 项重点`
    : "今日暂无收录";
  const next = highlight?.impact === "high" ? "下一项重点" : "下一项日程";

  return (
    <section className={styles.today} aria-labelledby="today-title">
      <div className={styles.todayHeading}>
        <h2 id="today-title"><Radio size={19} aria-hidden />今日关注</h2>
        <time dateTime={today}>{shortDate(today)} · {weekday(today)}</time>
      </div>
      <div className={styles.todayMeta}>
        {todayLabel}
        {date !== today && <span> · {highlight ? next : "最近收录"} {shortDate(date)}</span>}
      </div>
      <h3 style={{ textWrap: "balance" }}><time dateTime={date}>{event.time}</time> {event.title}</h3>
      <p>{event.description}</p>
      <Link href={getMarketDayPath(date)} prefetch={false}>
        {date === today ? "阅读今日简报" : "查看 " + shortDate(date) + " 市场日报"}<ArrowRight size={15} />
      </Link>
    </section>
  );
}

function WeekBrief({ week }: { week: MarketCalendarWeek }) {
  const event = week.focus[0] ?? week.events[0];
  const date = event.date;
  return (
    <section className={styles.today} aria-labelledby="selected-week-title">
      <div className={styles.todayHeading}>
        <h2 id="selected-week-title"><Radio size={19} aria-hidden />{week.focus.length ? "首项重点" : "首项日程"}</h2>
        <time dateTime={date}>{shortDate(date)} · {weekday(date)}</time>
      </div>
      <div className={styles.todayMeta}>{event.category} · 北京时间</div>
      <h3 style={{ textWrap: "balance" }}><time dateTime={date}>{event.time}</time> {event.title}</h3>
      <p>{event.description}</p>
      <Link href={getMarketDayPath(date)} prefetch={false}>
        查看 {shortDate(date)} 市场日报<ArrowRight size={15} />
      </Link>
    </section>
  );
}

function WeekOverview({ week, today }: { week: MarketCalendarWeek; today: string }) {
  const total = week.events.length;
  let start = 0;
  const slices = categories.flatMap(({ name, color }) => {
    const count = week.counts[name];
    if (!count) return [];
    const from = start;
    start += count;
    return [`${color} ${from / total}turn ${start / total}turn`];
  });
  const featured = week.focus.length ? week.focus : week.events;
  const active = featured.filter(event => event.date >= today);
  const highlights = (active.length ? active : featured).slice(0, 4);
  return (
    <section className={styles.overview} aria-labelledby="week-title">
      <div className={styles.row}>
        <h2 id="week-title">{weekStatus(week, today)}</h2>
        <span className={styles.muted}>{shortDate(week.start)} – {shortDate(week.end)}</span>
      </div>
      <div className={styles.breakdown}>
        <div className={styles.weekRing} style={{background: `conic-gradient(${slices.join(",")})`}}>
          <div><strong>{total}</strong>项事件</div>
        </div>
        <ul>
          {categories.map(({ name }) => (
            <li key={name} data-kind={name}><span>{name}</span><strong>{week.counts[name]}</strong></li>
          ))}
        </ul>
      </div>
      <div className={styles.row}>
        <h3><Star size={15} fill="currentColor" aria-hidden />{week.focus.length ? week.focus.length + " 项重点" : "日程速览"}</h3>
        <a href="#calendar-agenda" className={styles.link}>完整日程 <ArrowRight size={14} /></a>
      </div>
      <ul className={styles.highlights}>
        {highlights.map(event => <li key={event.id}>
          <Link href={getEventStory(event)?.href ?? getMarketDayPath(event.date)} prefetch={false} data-kind={event.category} data-list-lift="row">
            <time dateTime={event.date}>{shortDate(event.date)} · {event.time}</time>
            <span title={event.title}>{event.title}</span>
          </Link>
        </li>)}
      </ul>
    </section>
  );
}

function DayRow({ date, events, today }: { date: string; events: CalendarEvent[]; today: string }) {
  const picks = getDayPriorities(events).slice(0, 3);
  return (
    <div id={"day-" + date} className={styles.day}>
      <details name="market-agenda">
        <summary data-list-lift="row">
          <ChevronDown size={16} aria-hidden />
          <time dateTime={date}>{shortDate(date)} <span>{date === today ? "今天" : weekday(date)}</span></time>
          <div className={styles.teasers}>
            {picks.map(event => <span key={event.id} data-kind={event.category}>{getMarketEventLabel(event)}</span>)}
          </div>
          <small>{events.length} 项</small>
        </summary>
        <EventList events={events} />
      </details>
      <Link className={styles.dailyLink} href={getMarketDayPath(date)} aria-label={date + " 市场日报"} prefetch={false}>日报 <ArrowRight size={13} /></Link>
    </div>
  );
}

function WeeklyAgenda({ calendar, week }: { calendar: Calendar; week: MarketCalendarWeek }) {
  const index = calendar.weeks.indexOf(week);
  const older = calendar.weeks[index + 1];
  const newer = calendar.weeks[index - 1];
  const dates = [...new Set(week.events.map(event => event.date))];

  return (
    <section id="calendar-agenda" className={styles.agenda} aria-labelledby="agenda-title">
      <div className={styles.row}>
        <h2 id="agenda-title">一周大事</h2>
        <nav className={styles.nav} aria-label="切换周历">
          {older && <Link href={getMarketCalendarWeekPath(older.start)} prefetch={false}><ChevronLeft size={15} />上一周</Link>}
          <Link href={getMarketCalendarWeekPath(week.start)} prefetch={false}>{shortDate(week.start)} – {shortDate(week.end)}</Link>
          {newer && <Link href={getMarketCalendarWeekPath(newer.start)} prefetch={false}>下一周<ChevronRight size={15} /></Link>}
        </nav>
      </div>
      <div className={styles.days}>
        {dates.map(date => <DayRow key={date} date={date} events={getMarketDayEvents(date)} today={calendar.today} />)}
      </div>
      <div className={styles.row}>
        <p className={styles.muted}>时间按北京时区显示，盘前、盘后指美股交易时段。日程以发布机构或公司公告为准。</p>
        <nav className={styles.nav} aria-label="WiseTicks 市场日历">
          <a href="https://www.wise-etf.com/stocks/earnings">美股财报日历 <ArrowUpRight size={14} /></a>
          <a href={wiseDestinations.ipo.url}>IPO 新股日历 <ArrowUpRight size={14} /></a>
        </nav>
      </div>
    </section>
  );
}

function CalendarArchive({ calendar }: { calendar: Calendar }) {
  const { coverage, weeks } = calendar;
  if (!coverage.firstDate || !coverage.lastDate) return null;
  const months = new Map<string, MarketCalendarWeek[]>();
  for (const week of weeks) {
    const month = week.start.slice(0, 7);
    const group = months.get(month);
    if (group) group.push(week);
    else months.set(month, [week]);
  }
  return (
    <section id="calendar-archive" className={styles.archive} aria-labelledby="archive-title">
      <div className={styles.row}>
        <h2 id="archive-title">周历归档</h2>
        <p className={styles.muted}>{coverage.firstDate} 至 {coverage.lastDate} · 共 {coverage.weekCount} 周，{coverage.eventCount} 项日程</p>
      </div>
      <div className={styles.months}>
        {[...months].map(([month, group]) => (
          <details key={month}>
            <summary data-list-lift="row">{month.split("-")[0]} 年 {Number(month.slice(-2))} 月 <small>{group.length} 周</small><ChevronDown size={15} /></summary>
            {group.map(week => (
              <Link key={week.start} href={getMarketCalendarWeekPath(week.start)} prefetch={false} data-list-lift="row">
                {shortDate(week.start)} – {shortDate(week.end)} <small>{week.events.length} 项 · {week.focus.length} 项重点</small><ChevronRight size={14} />
              </Link>
            ))}
          </details>
        ))}
      </div>
    </section>
  );
}

export function VipOutlook() {
  return (
    <section className={styles.vip} aria-labelledby="vip-title">
      <Crown size={25} aria-hidden />
      <div>
        <h2 id="vip-title">Wise 如何看下周市场？</h2>
        <p>每周六晚更新，结合宏观数据和公司财报，聊聊下周值得关注的变化。</p>
      </div>
      <a href={MARKET_CALENDAR_VIP_URL}>看 VIP 周度观点 <ArrowUpRight size={15} /></a>
    </section>
  );
}

export function CalendarContent({ calendar, week, archive = false }: {
  calendar: Calendar;
  week: MarketCalendarWeek | undefined;
  archive?: boolean;
}) {
  if (!week) return (
    <div className={styles.page}>
      <h1 className="sr-only">市场关注日历</h1>
      <MarketSwitch active="calendar" />
      <p>暂无收录。</p>
    </div>
  );
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <MarketSwitch active="calendar" nested={archive} />
          {archive ? <h1>{weekDateLabel(week, true)}市场周历</h1> : <h1 className="sr-only">市场关注日历</h1>}
          <div className={styles.nav}>
            <span>北京时间</span>
            {archive && <Link href={MARKET_CALENDAR_PATH}>返回市场日历</Link>}
            <a href="#calendar-agenda">一周大事</a>
            <a href="#market-history">历史回顾</a>
            <a href="#calendar-archive">周历归档</a>
          </div>
        </div>
        <WeekActions start={week.start} end={week.end} events={week.events} isHistorical={week.end < calendar.today} />
      </header>
      <div className={styles.dashboard}>
        {week.start <= calendar.today && calendar.today <= week.end
          ? <TodayBrief today={calendar.today} /> : <WeekBrief week={week} />}
        <CalendarGrid days={marketDayPreviews} key={week.start} today={calendar.today} weekStart={week.start} weekEnd={week.end} />
        <WeekOverview week={week} today={calendar.today} />
      </div>
      <StoryList week={week} />
      <WeeklyAgenda calendar={calendar} week={week} />
      <VipOutlook />
      <MarketHistory today={calendar.today} />
      <CalendarArchive calendar={calendar} />
    </div>
  );
}
