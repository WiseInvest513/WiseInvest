import Link from "next/link";
import { ArrowUpRight, CalendarDays, ChartNoAxesCombined, ChartSpline, ChevronRight, NotebookPen } from "lucide-react";
import { MARKET_CALENDAR_PATH } from "@/lib/market-calendar";
import type { questionMarketLinks } from "@/lib/question-markets";
import styles from "./market-connections.module.css";

type Props = {
  links: NonNullable<ReturnType<typeof questionMarketLinks>>;
  title: string;
};

export function MarketConnections({ links: { records, tool, calendar }, title }: Props) {
  return <section aria-labelledby="market-connections-heading">
    <h2 id="market-connections-heading"><ChartSpline size={20} aria-hidden />{title}</h2>
    {records.map(item => (
      <Link key={item.href} className={styles.row} href={item.href} prefetch={false} data-list-lift="row">
        <span className={styles.icon} data-sample-tone="teal" data-lift-icon=""><NotebookPen size={16} aria-hidden /></span>
        <span><small><time dateTime={item.date}>{item.date}</time> · {item.kind}</small>{item.title}</span>
        <ChevronRight size={16} aria-hidden />
      </Link>
    ))}
    <Link className={styles.row} href={calendar.href} prefetch={false} data-list-lift="row">
      <span className={styles.icon} data-sample-tone="orange" data-lift-icon=""><CalendarDays size={16} aria-hidden /></span>
      {calendar.title}<ChevronRight size={16} aria-hidden />
    </Link>
    <a className={styles.row} href={tool.href} target="_blank" rel="noopener noreferrer" data-list-lift="row">
      <span className={styles.icon} data-sample-tone="violet" data-lift-icon=""><ChartNoAxesCombined size={16} aria-hidden /></span>
      <span>{tool.title}<small>{tool.hint}</small></span><ArrowUpRight size={16} aria-hidden />
    </a>
    {calendar.href !== MARKET_CALENDAR_PATH && <Link className={styles.calendar} href={MARKET_CALENDAR_PATH}>
      完整市场日历<ChevronRight size={15} aria-hidden />
    </Link>}
  </section>;
}
