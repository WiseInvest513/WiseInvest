"use client"

import { useId, useMemo, useState } from "react"
import type { KeyboardEvent, PointerEvent } from "react"
import history from "@/lib/article-drawdown-history.json"
import styles from "./article-drawdown-history.module.css"

const indices = {
  XNDX: { name: "纳斯达克 100", source: "FRED · NASDAQXNDX", url: "https://fred.stlouisfed.org/series/NASDAQXNDX" },
  SP500TR: { name: "标普 500", source: "Yahoo Finance · ^SP500TR", url: "https://finance.yahoo.com/quote/%5ESP500TR/history/" },
}
const cycles = ["互联网泡沫", "金融危机", "新冠疫情", "2022 年调整"]
type Ticker = keyof typeof indices
type DailyClose = [date: string, close: number]

function percent(value: number) {
  return (value > 0 ? "+" : value < 0 ? "−" : "") + Math.abs(value).toFixed(2) + "%"
}

const dollars = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function AmountExample({ peak, current, atLow, toLow }: {
  peak: number; current: { date: string; close: number }; atLow: boolean; toLow: () => void
}) {
  const name = useId()
  const [amount, setAmount] = useState(10_000)
  // Round the simulated value once, never the chart percentage.
  const cents = Math.round(amount * 100 * current.close / peak)
  const profit = cents - amount * 100
  return (
    <details className={styles.example}>
      <summary>美元总收益指数 · 金额示例</summary>
      <div className={styles.choice} role="group" aria-label="前高投入金额示例">
        <span>假设在前高一次投入</span>
        {[10_000, 100_000].map(value =>
          <label key={value}>
            <input type="radio" autoComplete="off" name={name} checked={amount === value} onChange={() => setAmount(value)} />
            {value / 10_000} 万美元
          </label>
        )}
      </div>
      <div className={styles.values}>
        <div>{atLow ? "区间低点" : "所选交易日"}<b>{current.date}</b></div>
        <div>市值（美元）<b>{dollars.format(cents / 100)}</b></div>
        <div>盈亏（美元）<b>{profit < 0 ? "−" : profit > 0 ? "+" : ""}{dollars.format(Math.abs(profit) / 100)}</b></div>
      </div>
      <div className={styles.assumption}>
        <span>按所选日与前高的收盘点位之比折算，未计税费和汇率变化。</span>
        <button type="button" disabled={atLow} onClick={toLow}>回到低点</button>
      </div>
    </details>
  )
}

// Date strings are US trading days. Use UTC day differences, including weekends,
// and a fixed starting level throughout each episode (not a rolling peak).
function plot(series: DailyClose[]) {
  const [start, peak] = series[0]
  const first = Date.parse(start)
  const duration = Date.parse(series[series.length - 1][0]) - first
  const points = series.map(([date, close]) => ({
    date, close,
    change: (close / peak - 1) * 100,
    x: (Date.parse(date) - first) / duration * 100,
  }))
  const low = points.reduce((min, p, i) => p.close < points[min].close ? i : min, 0)
  const step = Math.ceil(-points[low].change / 15) * 5
  const y = (value: number) => 8 - value * 88 / (step * 3)
  const path = points.map(p => (p.x * 10).toFixed(1) + "," + (y(p.change) * 4).toFixed(1)).join(" ")
  return { points, low, step, path, y, days: duration / 86_400_000 }
}

function Episode({ ticker, cycle }: { ticker: Ticker; cycle: number }) {
  const { points, low, step, path, y, days } = useMemo(
    () => plot(history[ticker][cycle] as DailyClose[]), [ticker, cycle]
  )
  const [selected, setSelected] = useState(low)
  const last = points.length - 1
  const current = points[selected]
  const index = indices[ticker]
  const returnDate = points[last].date
  function seek(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - box.left) * 100 / box.width
    // Select the nearest available close even across market holidays.
    let left = 0, right = last
    while (left < right) {
      const mid = (left + right) >> 1
      if (points[mid].x < x) left = mid + 1
      else right = mid
    }
    setSelected(left && x - points[left - 1].x < points[left].x - x ? left - 1 : left)
  }
  function stepDate(e: KeyboardEvent<HTMLDivElement>) {
    const targets: Record<string, number> = {
      ArrowLeft: selected - 1, ArrowDown: selected - 1, ArrowRight: selected + 1, ArrowUp: selected + 1,
      Home: 0, End: last,
    }
    if (!Object.hasOwn(targets, e.key)) return
    e.preventDefault()
    setSelected(Math.max(0, Math.min(last, targets[e.key])))
  }
  return (
    <>
      <div className={styles.summary}>
        <div>前高点位<b>{points[0].close.toFixed(2)}</b>{points[0].date}</div>
        <div>最大浮亏<b>{percent(points[low].change)}</b>{points[low].date}</div>
        <div>首次回本<b>{days.toLocaleString("zh-CN")} 天</b>{returnDate}</div>
      </div>
      <div className={styles.readout}>
        <span>{current.date}</span>
        <span>{current.close.toFixed(2)} 点</span>
        <b>{percent(current.change)}</b>
      </div>
      <div className={styles.plot} role="slider" tabIndex={0}
        aria-label={index.name + " · " + cycles[cycle] + "，用方向键逐日查看相对前高的涨跌"}
        aria-valuemin={0} aria-valuemax={last} aria-valuenow={selected}
        aria-valuetext={current.date + "，" + current.close.toFixed(2) + " 点，" + percent(current.change)}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); seek(e) }}
        onPointerMove={seek} onKeyDown={stepDate}>
        {[0, -step, -2 * step, -3 * step].map(value => (
          <span className={styles.grid} key={value} style={{ top: y(value) + "%" }}><span>{value}%</span></span>
        ))}
        <svg aria-hidden="true" viewBox="0 0 1000 400" preserveAspectRatio="none">
          <polygon points={"0,32 " + path + " 1000,32"} fill="currentColor" opacity=".09" />
          <polyline points={path} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="1.65" />
        </svg>
        <span className={styles.cursor} style={{ left: current.x + "%" }}>
          <span style={{ top: y(current.change) + "%" }} />
        </span>
      </div>
      <div className={styles.timeline}><span>{points[0].date}</span><span>滑动查看每日收盘</span><span>{returnDate}</span></div>
      <AmountExample peak={points[0].close} current={current} atLow={selected === low} toLow={() => setSelected(low)} />
      <figcaption className={styles.note}>
        美元总收益指数按美东交易日收盘值计算，各段前高为 0%，回本用时从前高起算，按日历日计。
        {ticker === "XNDX" && cycle === 1 && "这段采用 2007 年的阶段前高。"}
        {ticker === "SP500TR" && cycle === 3 && <span>标普 500 在 2023-12-13 收盘时首次回到前高。下方蓝皮书原表记为 2023-12-14。</span>}
        <a href={index.url} target="_blank" rel="noopener noreferrer">{index.source} ↗</a>
      </figcaption>
    </>
  )
}

export function ArticleDrawdownHistory() {
  const [ticker, setTicker] = useState<Ticker>("XNDX")
  const [cycle, setCycle] = useState(0)
  return (
    <figure data-drawdown-history="" className={styles.chart} aria-label="从前高到首次回本的每日盈亏">
      <div className={styles.heading}>
        <b>从前高到首次回本</b>
        <div className={styles.switch} role="group" aria-label="指数">
          {(Object.keys(indices) as Ticker[]).map(id =>
            <button key={id} type="button" aria-pressed={ticker === id} onClick={() => setTicker(id)}>{indices[id].name}</button>
          )}
        </div>
      </div>
      <div className={styles.cycles} role="group" aria-label="历史阶段">
        {cycles.map((label, i) =>
          <button key={label} type="button" aria-pressed={cycle === i} onClick={() => setCycle(i)}>{label}</button>
        )}
      </div>
      <Episode key={ticker + cycle} ticker={ticker} cycle={cycle} />
    </figure>
  )
}
