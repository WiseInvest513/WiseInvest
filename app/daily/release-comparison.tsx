import { ArrowUpRight, Clock3 } from "lucide-react";
import type { CalendarEvent } from "@/lib/calendar-events";
import { compareRelease, comparisonFor, type MacroSnapshot } from "@/lib/market-comparison";
import styles from "./release-comparison.module.css";

async function loadMacro(): Promise<MacroSnapshot | undefined> {
  try {
    const response = await fetch("https://www.wise-etf.com/api/market/macro", {
      next: { revalidate: 900 }, signal: AbortSignal.timeout(4000),
    });
    if (response.ok) return await response.json();
  } catch {
    // Retain the local publication schedule and confirmed results during an outage.
  }
}

export async function ReleaseComparison({ events }: { events: CalendarEvent[] }) {
  const schedules = events.map(comparisonFor).filter(item => item !== null);
  if (!schedules.length) return null;
  const snapshot = await loadMacro();
  return <div className={styles.groups}>
    {schedules.map(schedule => {
      const { event, label, rows, released, sources, snapshotTime, q } = compareRelease(schedule, snapshot);
      const revised = sources.some(([,name]) => name.startsWith("FRED"));
      return <section key={event.id} className={styles.comparison} aria-label={event.title + "数据对照"}>
        <div className={styles.head}>
          <strong>美国 · {label}</strong>
          <span><Clock3 size={14} aria-hidden /> 北京时间 {event.date} {event.time}</span>
        </div>
        <table aria-label={label + "数据对照"}>
          <thead><tr><th scope="col">指标</th><th scope="col">{q ? "日历前值" : "前值"}</th><th scope="col">市场预期</th><th scope="col">公布值</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.label}>
            <th scope="row">{row.label}</th>
            <td>{row.previous ?? <span>待核实</span>}</td>
            <td>{row.consensus ?? <span>待核实</span>}</td>
            <td>{row.actual ? <strong>{row.actual}</strong> : <span>{released ? "待核实" : "待公布"}</span>}</td>
          </tr>)}</tbody>
        </table>
        <div className={styles.source}>
          {sources.map(([url,name]) => <a href={url} key={url} target="_blank" rel="noopener noreferrer">{name}<ArrowUpRight size={12} aria-hidden /></a>)}
          {snapshotTime && <span>WiseTicks 快照 · {snapshotTime} 北京时间</span>}
          {!snapshotTime && <span>暂未取得 WiseTicks 快照，仅展示本站已核实的记录。</span>}
        </div>
        <p className={styles.note}>市场预期仅采用公布前留存、口径明确的记录。{revised && "FRED 数据含后续修订，可能与首发值不同。"}{q && "GDP 多次估计同一季度，日历前值可能是上次估计。"}</p>
      </section>;
    })}
  </div>;
}
