import { ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { getEventStory } from "@/lib/market-notes";
import { getDateKeyWeekday, type CalendarEvent } from "@/lib/calendar-events";
import styles from "./market-calendar.module.css";

export function shortDate(date: string) {
  return date.slice(5).replace("-", "/");
}

export function weekday(date: string) {
  return "周" + "日一二三四五六"[getDateKeyWeekday(date)];
}

export function EventList({ events }: { events: CalendarEvent[] }) {
  return (
    <ul className={styles.events}>
      {events.map(event => {
        const story = getEventStory(event);
        const time = /^\d{2}:\d{2}$/.test(event.time) ? event.date + "T" + event.time + ":00+08:00" : event.date;
        return (
          <li key={event.id} data-kind={event.category}>
            <details>
              <summary data-list-lift="row">
                <time dateTime={time}>{event.time}</time>
                <span className={styles.eventName}>
                  {event.impact === "high" && <b>重点</b>}
                  {event.title}
                </span>
                <span className={styles.tag}>{event.category}</span>
                <ChevronDown size={14} aria-hidden />
              </summary>
              <p>{event.description} {story && <Link className={styles.link} href={story.href}>阅读短文 <ArrowRight size={14} /></Link>}</p>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
