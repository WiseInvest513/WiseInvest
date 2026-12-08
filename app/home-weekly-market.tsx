import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CalendarDays, CalendarRange, ChartColumn, Crown, NotebookPen } from "lucide-react";
import vipEntry from "@/components/vip-entry.module.css";
import { addDaysToDateKey, calendarEvents, getBeijingTodayKey, getDateKeyWeekday, sortCalendarEvents } from "@/lib/calendar-events";
import styles from "./home-weekly-market.module.css";

const earningsCalendarHref = "https://www.wise-etf.com/stocks?view=earnings";
const vipWeeklyHref = "https://vip.wise-invest.org/daily";
const vipPublicIssue = {
  title: "本周美股：先等美联储和 CPI，英伟达与博通是关键",
  href: `${vipWeeklyHref}?issue=weekly-2026-12-07`,
  start: "2026-12-07",
  end: "2026-12-11",
};
const vipPreviousIssue = {
  title: "反弹还能不能继续，先看非农、AI 财报和芯片出口政策",
  href: `${vipWeeklyHref}?issue=weekly-2026-11-30`,
  start: "2026-11-30",
  end: "2026-12-04",
};
const panelArt = {
  calendar: { icon: CalendarDays, tone: "blue" },
  earnings: { icon: ChartColumn, tone: "green" },
  review: { icon: NotebookPen, tone: "orange" },
} as const;
const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"] as const;
const clockTime = /^\d{2}:\d{2}$/;
const beijingClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Shanghai",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function monthDay(date: string) {
  return date.slice(5).replace("-", "/");
}

function earningsForWeek(start: string) {
  const tradingDates = Array.from({ length: 5 }, (_, offset) => addDaysToDateKey(start, offset));
  const datesByMonthDay = new Map(tradingDates.map(date => [date.slice(5), date]));
  const compareDate = (a: { date: string; session: string }, b: { date: string; session: string }) =>
    a.date.localeCompare(b.date) || Number(a.session === "盘后") - Number(b.session === "盘后");

  const releases = calendarEvents.flatMap(event => {
    if (event.category !== "美股财报") return [];

    // The calendar stores Beijing dates. Use the explicit US date in the
    // description when showing a release alongside its US trading session.
    const release = /^美东(\d{2}-\d{2})(盘前|盘后)发布/.exec(event.description);
    const company = /^(.+?)（([A-Z0-9.\-]+)）/.exec(event.title);
    if (!release || !company) return [];

    const [, day, session] = release;
    const date = datesByMonthDay.get(day);
    if (!date || (event.date !== date && event.date !== addDaysToDateKey(date, 1))) return [];

    const [, name, symbol] = company;
    return [{ name, symbol, date, session, highImpact: event.impact === "high" }];
  });

  const selected = releases
    .sort((a, b) => Number(b.highImpact) - Number(a.highImpact) || compareDate(a, b))
    .slice(0, 3)
    .sort(compareDate);

  return tradingDates.flatMap(date => {
    const entries = selected.filter(release => release.date === date);
    return entries.length ? [{ date, entries }] : [];
  });
}

function PanelLead({ subject, title, description }: { subject: keyof typeof panelArt; title: string; description: string }) {
  const { icon: Icon, tone } = panelArt[subject];

  return (
    <div className={styles.panelLead}>
      <div>
        <h3>
          <span data-site-tile="" data-sample-tone={tone}><Icon aria-hidden="true" /></span>
          <span>{title}</span>
        </h3>
        <p>{description}</p>
      </div>
      <Image
        src={`/images/home/weekly-market-${subject}.webp`}
        alt=""
        width={640}
        height={360}
        unoptimized
        className={styles.cover}
      />
    </div>
  );
}

function IssueLink({ issue, label }: { issue: typeof vipPublicIssue; label: string }) {
  return (
    <li className={styles.issue}>
      <p className={styles.issueMeta}>
        <strong>{label}</strong>
        <span><time dateTime={issue.start}>{monthDay(issue.start)}</time>–<time dateTime={issue.end}>{monthDay(issue.end)}</time></span>
      </p>
      <a className={styles.issueTitle} href={issue.href}>
        {issue.title} <ArrowUpRight size={13} aria-hidden="true" />
      </a>
    </li>
  );
}

export function HomeWeeklyMarket() {
  const today = getBeijingTodayKey();
  const currentTime = beijingClock.format();
  const daysSinceMonday = (getDateKeyWeekday(today) + 6) % 7;
  const weekStart = addDaysToDateKey(today, -daysSinceMonday);
  const weekEnd = addDaysToDateKey(weekStart, 6);
  const earnings = earningsForWeek(weekStart);
  const focusEvents = sortCalendarEvents(calendarEvents.filter(event =>
    event.category !== "美股财报" && event.impact === "high" &&
    event.date >= today && event.date <= weekEnd &&
    (event.date !== today || !clockTime.test(event.time) || event.time >= currentTime),
  ));
  const macroEvent = focusEvents.find(event => event.category === "宏观");
  const dataEvent = focusEvents.find(event => event.category === "经济数据");
  const highlights = macroEvent && dataEvent ? sortCalendarEvents([macroEvent, dataEvent]) : focusEvents.slice(0, 2);
  const showVipIssue = vipPublicIssue.start >= weekStart && vipPublicIssue.start <= today;

  return (
    <section aria-labelledby="home-weekly-market" className={styles.section}>
      <header className={styles.header}>
        <h2 id="home-weekly-market" className={styles.heading}>
          <span data-site-tile="" data-sample-tone="blue"><CalendarRange aria-hidden="true" /></span>
          本周怎么看市场
        </h2>
        <div className={styles.weekMeta}>
          <span className={styles.weekRange}>
            <time dateTime={weekStart}>{monthDay(weekStart)}</time>
            <span aria-hidden="true">–</span>
            <span className="sr-only">至</span>
            <time dateTime={weekEnd}>{monthDay(weekEnd)}</time>
          </span>
          <p>市场大事与 VIP 观点每周六晚更新（北京时间）</p>
        </div>
      </header>

      <ol className={styles.edition} role="list">
        <li className={styles.panel}>
          <PanelLead
            subject="calendar"
            title="市场大事"
            description="先确认公布时间，数据出来后再对照实际值和市场预期。"
          />
          {highlights.length > 0 ? (
            <div className={styles.detail}>
              <p className={styles.detailLabel}>接下来的重点 <span>北京时间</span></p>
              <ul className={styles.eventList}>
                {highlights.map(event => (
                  <li key={event.id}>
                    <time dateTime={clockTime.test(event.time) ? `${event.date}T${event.time}+08:00` : event.date}>
                      {monthDay(event.date)} {event.time}
                    </time>
                    <span>{event.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : <p className={styles.summary}>在日历中查看宏观会议和经济数据，也可按月份回看。</p>}
          <div className={styles.actions}>
            <button type="button" className={styles.action} data-wise-weekly-calendar="" aria-haspopup="dialog">
              打开市场日历 <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </li>
        <li className={styles.panel}>
          <PanelLead
            subject="earnings"
            title="美股财报"
            description="先按股票代码找到公司。盘前是开盘前披露，盘后是收盘后披露。"
          />
          {earnings.length > 0 ? (
            <div className={styles.detail}>
              <p className={styles.detailLabel}>本周日程 <span>美东时间</span></p>
              <ol className={styles.timeline} role="list" aria-label="本周财报日程，美东时间">
                {earnings.map(({ date, entries }) => (
                  <li key={date}>
                    <time dateTime={date} className={styles.timelineDate}>
                      {monthDay(date)} <span>{weekdays[getDateKeyWeekday(date)]}</span>
                    </time>
                    <ul className={styles.releases}>
                      {entries.map(({ name, symbol, session }) => (
                        <li key={`${symbol}-${session}`}>
                          <span><strong>{symbol}</strong> {name}</span>
                          <span className={styles.session}>{session}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
          ) : <p className={styles.summary}>查看完整周历中的财报日期、场次与已公布结果。</p>}
          <div className={styles.actions}>
            <a className={styles.action} href={earningsCalendarHref}>
              查看完整财报周历 <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </li>
        <li className={styles.panel}>
          <PanelLead
            subject="review"
            title="VIP 本周怎么看"
            description="先读本周关注什么，再回看上期怎么判断，同一个主题前后对着读。"
          />
          <div className={styles.detail}>
            {showVipIssue ? (
              <ul className={styles.issues}>
                <IssueLink issue={vipPublicIssue} label="本期" />
                <IssueLink issue={vipPreviousIssue} label="上期" />
              </ul>
            ) : (
              <a className={styles.issueTitle} href={vipWeeklyHref}>
                查看最新市场观察 <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            )}
          </div>
          <div className={`${styles.actions} ${styles.vipActions}`}>
            <a className={styles.action} href={`${vipWeeklyHref}#observation-calendar`}>
              往期市场观察 <ArrowUpRight size={15} aria-hidden="true" />
            </a>
            <Link href="/vip/apply" prefetch={false} className={`${vipEntry.cta} ${vipEntry.motion}`}>
              <span className={vipEntry.crown} aria-hidden="true"><Crown size={14} /></span> 加入 VIP
            </Link>
          </div>
        </li>
      </ol>
    </section>
  );
}
