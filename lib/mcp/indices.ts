import { z } from "zod";
import { defineTool, TICKS, ToolError } from "./core";
import { ticks } from "./ticks";

const indexes = {
  NDX: { name: "纳斯达克100", ticker: "^NDX" },
  SPX: { name: "标普500", ticker: "^GSPC" },
  DJI: { name: "道琼斯工业指数", ticker: "^DJI" },
};
const symbol = z.enum(["NDX", "SPX", "DJI"]).describe("纳斯达克100 用 NDX，标普500 用 SPX，道琼斯工业指数用 DJI");
const date = z.string().date();
const ny = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" });
const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86400000;
const pct = z.number().finite().gt(-100).transform(value => Number(value.toFixed(4)));
const episode = z.object({
  peak: date, peak_close: z.number().finite().positive(),
  trough: date, trough_close: z.number().finite().positive(),
  drawdown_pct: pct, recovery: date.nullable(), days: z.number().int().positive(),
}).transform(row => ({
  peak: row.peak, peakClose: row.peak_close, trough: row.trough, troughClose: row.trough_close,
  drawdownPct: row.drawdown_pct, recovery: row.recovery, days: row.days,
}));

// WiseTicks computes the statistics from all daily closes. Its chart series is
// sampled monthly, so it must not be used to recompute drawdowns or returns.
const history = z.object({
  status: z.enum(["available", "stale"]),
  data: z.object({
    key: symbol, symbol: z.string(), start: date, as_of: date, observations: z.number().int().min(9500).max(16000),
    basis: z.literal("daily_close_price_index"), currency: z.literal("USD"),
    sources: z.array(z.object({ url: z.string() })).max(10),
    metrics: z.object({
      cumulative_pct: pct, cagr_pct: pct,
      max_growth: z.object({ pct, start: date, end: date }),
      max_drawdown: episode.nullable(), longest_recovery: episode.nullable(),
      ongoing: episode.nullable(), episodes: z.array(episode).max(8),
    }),
  }),
}).refine(({ data }) => {
  const { start, as_of: end, metrics: m } = data;
  const growth = m.max_growth;
  if (days(start, end) < 14608 || days(start, end) > 14618 || end > ny.format() ||
      data.symbol !== indexes[data.key].ticker || growth.start < start || growth.end > end ||
      growth.start > growth.end || growth.pct < 0 || m.ongoing?.recovery || m.longest_recovery?.recovery === null) return false;
  return [m.max_drawdown, m.longest_recovery, m.ongoing, ...m.episodes].every(e => !e ||
    (start <= e.peak && e.peak < e.trough && e.trough <= end && e.troughClose < e.peakClose &&
      (!e.recovery || (e.trough < e.recovery && e.recovery <= end)) &&
      days(e.peak, e.recovery ?? end) === e.days &&
      Math.abs((e.troughClose / e.peakClose - 1) * 100 - e.drawdownPct) < 0.001));
});

export const indexTool = defineTool("get_index_history", "指数历史涨幅、回撤与回本时间",
  "查纳斯达克100、标普500或道琼斯工业指数近40年日收盘的累计涨幅、年化、最大回撤、最长已完成回本区间和仍在等待的区间。美元价格指数，不含股息。每次查一个指数。",
  { symbol }, { symbol: "NDX" }, async ({ symbol }) => {
    const snapshot = history.safeParse(await ticks<unknown>("/api/index-history/" + symbol));
    if (!snapshot.success || snapshot.data.data.key !== symbol) {
      throw new ToolError("该指数历史快照缺失或口径不符，请到 WiseTicks 的 ETF 百科核对。");
    }
    const { status, data } = snapshot.data;
    const { start, as_of: asOf, observations, basis, currency, metrics: m } = data;
    const { name, ticker } = indexes[symbol];
    const stale = status === "stale" || days(asOf, ny.format()) > 5;
    const max = m.max_drawdown;
    const longest = m.longest_recovery;
    const summary = [
      `${name}（${symbol}）${start} 至 ${asOf}${stale ? "，历史快照待更新" : ""}，美元价格指数，不含股息。`,
      `累计涨幅 ${m.cumulative_pct}%，年化 ${m.cagr_pct}%。`,
      max && `区间内最大回撤 ${max.drawdownPct}%（${max.peak} 至 ${max.trough}），${max.recovery ? max.recovery + " 重返前高，距前高 " + max.days + " 个日历日" : "截至期末尚未恢复"}。`,
      longest && `最长已完成回本用时 ${longest.days} 个日历日（${longest.peak} 至 ${longest.recovery}）。`,
    ].filter(Boolean).join("\n");
    const sources = [{ title: "WiseTicks · " + name + " 历史回撤", url: TICKS + "/etf/encyclopedia?index=" + symbol + "#history" }];
    for (const { url } of data.sources) {
      if (url === "https://finance.yahoo.com/quote/" + encodeURIComponent(ticker) + "/history/") {
        sources.push({ title: "Yahoo Finance · " + ticker, url });
      } else if (symbol === "DJI" && url === "https://svmiller.com/stevedata/reference/DJIA.html") {
        sources.push({ title: "Steve Miller · 道琼斯历史日线", url });
      }
    }
    return {
      summary, asOf, sources,
      data: {
        symbol, name, start, asOf, observations, basis, currency, stale,
        cumulativePct: m.cumulative_pct, cagrPct: m.cagr_pct, maxGrowth: m.max_growth,
        maxDrawdown: max, longestRecovery: longest, ongoing: m.ongoing, episodes: m.episodes,
      },
      warnings: [
        "仅统计近 40 年，区间最大回撤可能与指数创立以来的最大回撤不同。",
        "按美元价格指数日收盘统计，不含股息再投资、汇率、税费和基金成本。历史结果无法预测未来。",
        "回本天数从前高算至首次收盘重返前高。未恢复区间只统计到快照截止日，单列在 ongoing 中。",
        ...(stale ? ["快照待更新，请按标注日期引用。"] : []),
      ],
    };
  });
