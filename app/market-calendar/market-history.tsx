import { Fragment, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronRight, History } from "lucide-react";
import { getMarketHistory } from "@/lib/market-history";
import { getMarketDayPath } from "@/lib/market-calendar";
import { getEventStory } from "@/lib/market-notes";
import styles from "./market-history.module.css";

type HistoryGroup = ReturnType<typeof getMarketHistory>["topics"][number];

const topicColors = {
  CPI: "var(--important, #fa4058)",
  PPI: "#ff962e",
  PCE: "#f3bf22",
  美联储: "var(--data, #376ef5)",
  美股财报: "var(--earnings, #0eb78b)",
  其他事件: "#83b6f8",
};

function donutBackground(topics: HistoryGroup[], total: number) {
  let offset = 0;
  const slices = topics.map(({ topic, events }) => {
    const start = offset / total;
    offset += events.length;
    const end = offset / total;
    const gap = Math.min((end - start) / 6, 0.002);
    return `${topicColors[topic]} ${start}turn ${end - gap}turn, var(--sample-paper) ${end - gap}turn ${end}turn`;
  });
  return `conic-gradient(${slices.join(", ")})`;
}

function TopicDays({ dates, topic }: HistoryGroup) {
  const months = new Map<string, string[]>();
  for (const date of dates) {
    const month = date.slice(0, 7);
    if (!months.has(month)) months.set(month, []);
    months.get(month)?.push(date);
  }

  return (
    <details className={styles.dates}>
      <summary>按日期查看相关日报 · {dates.length} 天 <ChevronDown size={14} aria-hidden /></summary>
      {[...months].map(([month, entries]) => (
        <div key={month} className={styles.month}>
          <time dateTime={month}>{month}</time>
          <div>
            {entries.map(date => (
              <a key={date} href={getMarketDayPath(date)} aria-label={`${date} ${topic}日报`} data-list-lift="tile">
                <time dateTime={date}>{date.slice(-2)}</time>
              </a>
            ))}
          </div>
        </div>
      ))}
    </details>
  );
}

function TopicPanel({ group }: { group: HistoryGroup }) {
  const { topic, release, events } = group;
  return (
    <section className={styles.panel} id={`history-${topic}`} aria-label={`${topic}历史记录`}>
      {release && (
        <div className={styles.release}>
          <div className={styles.releaseMeta}>
            <span>公布结果 · <time dateTime={release.date}>{release.date}</time></span>
            <a href={release.url}>{release.source} <ArrowUpRight size={13} aria-hidden /></a>
          </div>
          <h3>
            <a href={release.href ?? getMarketDayPath(release.date)}>
              {release.title} <ArrowRight size={15} aria-hidden />
            </a>
          </h3>
          <p>{release.summary}</p>
        </div>
      )}
      <h4>{topic} · 当时关注什么</h4>
      {events.slice(0, 3).map(event => (
        <details className={styles.event} key={event.id}>
          <summary data-list-lift="row">
            <time dateTime={event.date}>{event.date.slice(5).replace("-", "/")} · {event.time}</time>
            <span>{event.title}</span>
            <ChevronDown size={14} aria-hidden />
          </summary>
          <p>
            {event.description}{" "}
            <a href={getEventStory(event)?.href ?? getMarketDayPath(event.date)}>{getEventStory(event) ? "阅读短文" : "当日日报"} <ArrowRight size={13} aria-hidden /></a>
          </p>
        </details>
      ))}
      <TopicDays {...group} />
    </section>
  );
}

export function MarketHistory({ today }: { today: string }) {
  const { total, days, topics } = getMarketHistory(today);
  if (!total) return null;
  const firstDay = days[days.length - 1];
  const defaultTopic = topics.find(group => group.release) ?? topics[0];

  return (
    <section id="market-history" className={styles.history} aria-labelledby="history-title">
      <header>
        <h2 id="history-title"><History size={20} aria-hidden />历史事件回顾</h2>
        <p>
          <time dateTime={firstDay}>{firstDay}</time> 至 <time dateTime={days[0]}>{days[0]}</time>
          <span>共 {days.length} 天有记录</span>
        </p>
      </header>
      <div className={styles.explorer} style={{ "--topic-count": topics.length } as CSSProperties}>
        <div className={styles.ring} style={{ background: donutBackground(topics, total) }}>
          <div><strong>{total}</strong><span>历史事件</span></div>
        </div>
        {topics.map((group, index) => (
          <Fragment key={group.topic}>
            <input
              className={styles.radio}
              type="radio"
              name="market-history-topic"
              id={`select-${group.topic}`}
              aria-controls={`history-${group.topic}`}
              defaultChecked={group === defaultTopic}
            />
            <label
              className={styles.option}
              htmlFor={`select-${group.topic}`}
              style={{ gridRow: index + 2, "--topic-color": topicColors[group.topic] } as CSSProperties}
            >
              <span className={styles.dot} aria-hidden />
              {group.topic}
              <strong>{group.events.length}</strong>
              <ChevronRight size={13} aria-hidden />
            </label>
            <TopicPanel group={group} />
          </Fragment>
        ))}
      </div>
    </section>
  );
}
