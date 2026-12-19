"use client";

import { useState } from "react";
import { ArrowUpRight, Calculator, RotateCcw } from "lucide-react";
import { getTicksHref } from "@/lib/home-journeys";
import { premiumPercent, type PremiumExample } from "@/lib/premium-example";

export function ArticlePremiumExample({ example }: { example: PremiumExample }) {
  const [price, setPrice] = useState(example.price);
  const [base, setBase] = useState(example.nav);
  const [mode, setMode] = useState<"nav" | "iopv">("nav");
  const rate = premiumPercent(price, base);
  const changed = price !== example.price || base !== example[mode];
  const reference = mode === "nav" ? "单位净值" : "收盘 IOPV";
  const inputClass = "mt-1 block w-full min-w-0 rounded-lg border border-[var(--sample-line)] bg-[var(--sample-paper)] px-3 py-2 text-base text-[var(--sample-ink)] tabular-nums focus-visible:outline-2 focus-visible:outline-[var(--sample-link)]";

  return (
    <section data-reading-chrome aria-label="ETF 折溢价试算" className="my-5 rounded-xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-4 text-sm leading-6 text-[var(--sample-ink)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="inline-flex items-center gap-2 text-base"><Calculator size={18} aria-hidden />折溢价试算</strong>
        <button type="button" className="inline-flex items-center gap-1 rounded py-1 font-medium text-[var(--sample-link)] hover:underline"
          onClick={() => { setPrice(example.price); setBase(example.nav); setMode("nav"); }}>
          <RotateCcw size={14} aria-hidden />恢复示例
        </button>
      </div>
      <div className="text-[var(--sample-muted)]">{example.code} · {example.date} 历史示例</div>
      <div role="group" aria-label="参考口径" className="my-3 flex flex-wrap gap-2">
        {(["nav", "iopv"] as const).map(key => (
          <button key={key} type="button" aria-pressed={key === mode}
            onClick={() => { setMode(key); setBase(example[key]); }}
            className="rounded-lg border border-[var(--sample-line)] px-3 py-1.5 text-sm font-semibold aria-pressed:border-[var(--sample-link)] aria-pressed:bg-[var(--sample-canvas)] aria-pressed:text-[var(--sample-link)]">
            {key === "nav" ? "单位净值" : "收盘 IOPV"}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0">市场价格（元）
          <input className={inputClass} inputMode="decimal" value={price} maxLength={18} onChange={e => setPrice(e.target.value.trim())} />
        </label>
        <label className="min-w-0">{reference}（元）
          <input className={inputClass} inputMode="decimal" value={base} maxLength={18} onChange={e => setBase(e.target.value.trim())} />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sample-line)] pt-3">
        <output aria-live="polite" className="min-w-0 [overflow-wrap:anywhere]">
          {rate === null ? "价格和参考值都需大于 0，最多保留 8 位小数。" :
            <><span className="block text-[var(--sample-muted)]">{changed ? "自定义试算" : "历史复算"} · 相对{reference}</span>
              <strong className="text-xl tabular-nums text-[var(--sample-link)]">{rate > 0 ? "溢价 " : rate < 0 ? "折价 " : "平价 "}{Math.abs(rate).toFixed(2)}%</strong></>}
        </output>
        <a href={getTicksHref("/etf/" + example.code)} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1 py-2 text-sm font-semibold text-[var(--sample-link)] hover:underline">
          查看 {example.code} 最新数据<ArrowUpRight size={16} aria-hidden />
        </a>
      </div>
      <div className="mt-1 text-xs leading-5 text-[var(--sample-muted)]">切换口径会载入对应的历史参考值。对照 WiseTicks 数据时，请核对日期。</div>
    </section>
  );
}
