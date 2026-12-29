import { ArrowUpRight, Clock3 } from "lucide-react";
import type { CalendarEvent } from "@/lib/calendar-events";
import { compareRelease, comparisonFor, pceHistory, type MacroSnapshot } from "@/lib/market-comparison";
import { getTicksHref } from "@/lib/home-journeys";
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

function PceTrend({ points }: { points: ReturnType<typeof pceHistory> }) {
  if (!points.length) return null;
  const values = points.flatMap(p => [p.overall, p.core]);
  const low = Math.floor(Math.min(...values) * 2) / 2;
  const high = Math.max(low + 0.5, Math.ceil(Math.max(...values) * 2) / 2);
  const x = (i: number) => 12 + i * 76 / (points.length - 1);
  const y = (value: number) => 8 + (high - value) * 74 / (high - low);
  const last = points[points.length - 1];
  return <figure className={styles.trend}>
    <figcaption>
      <strong>PCE 同比趋势</strong>
      <span>整体 {last.overall.toFixed(1)}%</span>
      <span>核心 {last.core.toFixed(1)}%</span>
    </figcaption>
    <div className={styles.plot}>
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none">
        {[8, 45, 82].map(v => <line key={v} x1="12" x2="88" y1={v} y2={v} stroke="var(--sample-line)" vectorEffect="non-scaling-stroke" />)}
        {(["overall", "core"] as const).map(key => <polyline key={key} fill="none" strokeWidth="2.4"
          stroke={key === "core" ? "var(--core)" : "var(--overall)"} strokeDasharray={key === "core" ? "6 3" : undefined}
          vectorEffect="non-scaling-stroke" points={points.map((p,i) => x(i) + "," + y(p[key])).join(" ")} />)}
      </svg>
      {[high, (high + low) / 2, low].map(v => <span key={v} style={{ top:y(v)+"%" }}>{Number(v.toFixed(2))}%</span>)}
      {[0, Math.floor(points.length / 2), points.length - 1].map(i =>
        <time key={i} style={{ left:x(i)+"%" }}>{points[i].month}</time>)}
    </div>
    <details>
      <summary>逐月数据 · FRED 修订值，可能与上表首发值不同</summary>
      <table aria-label="PCE 逐月同比"><thead><tr><th>月份</th><th>整体</th><th>核心</th></tr></thead>
        <tbody>{points.map(p => <tr key={p.month}><th scope="row">{p.month}</th><td>{p.overall.toFixed(2)}%</td><td>{p.core.toFixed(2)}%</td></tr>)}</tbody>
      </table>
    </details>
  </figure>;
}

export async function ReleaseComparison({ events }: { events: CalendarEvent[] }) {
  const schedules = events.map(comparisonFor).filter(item => item !== null);
  if (!schedules.length) return null;
  const snapshot = await loadMacro();
  return <div className={styles.groups}>
    {schedules.map(schedule => {
      const { event, label, rows, released, sources, snapshotTime, q } = compareRelease(schedule, snapshot);
      const pce = schedule.metric === "pce";
      const trend = pceHistory(schedule, snapshot);
      const gdpThird = q && sources.some(([,name]) => name.startsWith("BEA ·") && name.includes("第三次估计"));
      const revised = sources.some(([,name]) => name.startsWith("FRED"));
      return <section data-pce={pce || undefined} key={event.id} className={styles.comparison} aria-label={event.title + "数据对照"}>
        <div className={styles.head}>
          <strong>美国 · {label}{pce && " PCE"}</strong>
          <span><Clock3 size={14} aria-hidden /> 北京时间 {event.date} {event.time}</span>
        </div>
        <table aria-label={label + "数据对照"}>
          <thead><tr><th scope="col">指标</th><th scope="col">{q ? "日历前值" : "前值"}</th>{!pce && <th scope="col">市场预期</th>}<th scope="col">公布值</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.label}>
            <th scope="row">{q ? <>实际 GDP <span style={{ whiteSpace: "nowrap" }}>年化环比</span></> : row.label}</th>
            <td>{row.previous ?? <span>暂无前值</span>}</td>
            {!pce && <td>{row.consensus ?? <span>暂无记录</span>}</td>}
            <td>{row.actual ? <strong>{row.actual}</strong> : <span>{released ? "待核实" : "待公布"}</span>}</td>
          </tr>)}</tbody>
        </table>
        {pce && <p className={styles.note}>未留存公布前同口径的市场预期。{!revised && sources.length > 0 && "表中采用各月首次公布值。"}</p>}
        {rows.map(row => row.consensusAt && <p className={styles.note} key={row.label}>
          {row.label}预期留存于北京时间 {row.consensusAt}。
        </p>)}
        <PceTrend points={trend} />
        <div className={styles.source}>
          {pce && <a href={getTicksHref("/stocks/macro/pce")}>WiseTicks · 查看 PCE<ArrowUpRight size={12} aria-hidden /></a>}
          {q && <a href={getTicksHref("/stocks/macro/gdp")}>WiseTicks · 查看 GDP<ArrowUpRight size={12} aria-hidden /></a>}
          {sources.map(([url,name]) => <a href={url} key={url} target="_blank" rel="noopener noreferrer">{name}<ArrowUpRight size={12} aria-hidden /></a>)}
          {snapshotTime && !rows.some(row => row.consensusAt === snapshotTime) && <span>WiseTicks 快照 · {snapshotTime} 北京时间</span>}
          {!snapshotTime && <span>暂未取得 WiseTicks 快照，仅展示本站已核实的记录。</span>}
        </div>
        {!pce && <p className={styles.note}>市场预期仅采用公布前留存、口径明确的记录。{revised && "FRED 数据含后续修订，可能与首发值不同。"}{gdpThird ? "日历前值为同一季度第二次估计，公布值为第三次估计。" : q && "GDP 多次估计同一季度，日历前值可能是上次估计。"}</p>}
        {pce && revised && <p className={styles.note}>FRED 数据含后续修订，可能与首发值不同。</p>}
      </section>;
    })}
  </div>;
}
