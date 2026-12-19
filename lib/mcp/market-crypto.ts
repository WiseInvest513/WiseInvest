import { z } from "zod";
import { defineTool, TICKS, ToolError } from "./core";
import { finite, row, rows, snapshot, timestamp } from "./market-data";

const recent = (asOf: string | null, minutes: number) => !!asOf && Date.now() - Date.parse(asOf) <= minutes * 60_000;
const beijing = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Shanghai", dateStyle: "short", timeStyle: "medium",
});
const time = (iso: string) => beijing.format(Date.parse(iso));
function nonnegative(value: unknown) {
  const n = finite(value);
  return n !== null && n >= 0 ? n : null;
}

// The chart uses a different upstream provider and currency. Only the still-open
// bar can give a recent observation. Its closing time is not the quote time.
async function chartReference(symbol: string) {
  const { status, checkedAt, data } = await snapshot("/api/crypto/analysis?symbol=" + symbol + "&interval=15m");
  if (status !== "fresh" || !checkedAt || !recent(checkedAt, 2)
    || data.source !== "Binance Spot" || data.quote_currency !== "USDT") return null;
  const candle = rows(data.candles).at(-1);
  if (!candle || candle.state !== "forming" || candle.symbol !== symbol + "USDT"
    || candle.interval !== "15m" || candle.quoteCurrency !== "USDT") return null;
  const openedAt = timestamp(candle.openedAt), closedAt = timestamp(candle.closedAt, true);
  const value = finite(candle.close), low = finite(candle.low), high = finite(candle.high);
  if (!openedAt || !closedAt || value === null || low === null || high === null || low <= 0
    || value < low || value > high) return null;
  const start = Date.parse(openedAt), end = Date.parse(closedAt), checked = Date.parse(checkedAt);
  if (start % 900_000 || end - start !== 899_999 || checked < start || checked > Date.now() || end < Date.now()) return null;
  return {
    symbol: candle.symbol, priceUsdt: value, currency: "USDT", source: data.source,
    interval: candle.interval, state: candle.state, checkedAt, openedAt, closesAt: closedAt,
  };
}

function liquidationFor(symbol: string, input: unknown) {
  const liquidation = row(input), asOf = timestamp(liquidation.as_of);
  const matches = rows(row(row(liquidation.periods)["24h"]).rows).filter(r => r.symbol === symbol);
  if (!asOf || matches.length !== 1) return null;
  const longUsd = nonnegative(matches[0].long_usd), shortUsd = nonnegative(matches[0].short_usd);
  if (longUsd === null || shortUsd === null) return null;
  return { longUsd, shortUsd, totalUsd: finite(longUsd + shortUsd), asOf, stale: !recent(asOf, 15) };
}

function venueFor(exchange: "OKX" | "Bybit", symbol: string, input: unknown) {
  const instrument = exchange === "OKX" ? symbol + "-USDT-SWAP" : symbol + "USDT";
  const currency = exchange === "OKX" ? "USD" : "USDT";
  const r = rows(input).find(item => item.exchange === exchange && item.instrument === instrument && item.status !== "unavailable");
  const fundingAsOf = timestamp(r?.funding_as_of), oiAsOf = timestamp(r?.oi_as_of);
  const rate = fundingAsOf ? finite(r?.funding_rate) : null;
  const settlement = timestamp(r?.funding_at, true);
  const funding = fundingAsOf && rate !== null ? {
    ratePct: finite(+(rate * 100).toFixed(8)), asOf: fundingAsOf, settlement, intervalHours: nonnegative(r?.interval_hours),
    stale: r?.funding_stale !== false || !recent(fundingAsOf, 5) || !settlement || Date.parse(settlement) <= Date.now(),
  } : null;
  const value = r?.oi_currency === currency ? nonnegative(r.open_interest) : null;
  const openInterest = oiAsOf && value !== null ? {
    value, currency, coins: nonnegative(r?.oi_coin), basis: exchange === "OKX" ? "交易所持仓" : "单边持仓",
    asOf: oiAsOf, stale: r?.oi_stale !== false || !recent(oiAsOf, 5),
  } : null;
  const status = !funding && !openInterest ? "unavailable"
    : r?.status === "fresh" && funding?.stale === false && openInterest?.stale === false ? "fresh" : "stale";
  return { exchange, instrument, funding, openInterest, status };
}

export const cryptoMarket = defineTool("get_crypto_market", "加密行情与永续合约",
  "查 BTC 或 ETH 的美元行情、24 小时清算、OKX 和 Bybit 的 USDT 永续资金费率与未平仓量。各项有独立时点。美元报价延迟或缺失时可另查到 USDT 参考价，保留原币种与检查时间。",
  { symbol: z.enum(["BTC", "ETH"]).default("BTC") }, { symbol: "BTC" }, async ({ symbol }) => {
    const [market, contracts] = await Promise.all([
      snapshot("/api/crypto/market"), snapshot("/api/crypto/derivatives?symbol=" + symbol),
    ]);
    const asset = rows(market.data.assets).find(r => r.symbol === symbol && r.id === (symbol === "BTC" ? "bitcoin" : "ethereum"));
    const asOf = timestamp(asset?.as_of), priceUsd = finite(asset?.price_usd);
    const spot = asOf && priceUsd !== null && priceUsd > 0 ? {
      priceUsd, change24hPct: finite(asset?.change_24h_pct), change7dPct: finite(asset?.change_7d_pct),
      marketCapUsd: nonnegative(asset?.market_cap_usd), volume24hUsd: nonnegative(asset?.volume_24h_usd),
      asOf, stale: market.status !== "fresh" || !recent(asOf, 5),
    } : null;
    const usdtReference = !spot || spot.stale ? await chartReference(symbol) : null;
    const liquidation24h = liquidationFor(symbol, market.data.liquidation);
    const items = contracts.data.symbol === symbol && contracts.data.contract_type === "USDT perpetual" ? contracts.data.rows : null;
    const derivatives = [venueFor("OKX", symbol, items), venueFor("Bybit", symbol, items)];
    if (!spot && !usdtReference && !liquidation24h && derivatives.every(v => v.status === "unavailable")) {
      throw new ToolError(`暂时没有可核对的 ${symbol} 行情和合约数据。`);
    }
    const price = spot ? `${priceUsd} 美元${spot.stale ? "（延迟）" : ""}` : "美元报价缺失";
    const change = spot?.change24hPct != null ? `，24 小时涨跌 ${spot.change24hPct}%` : "";
    const warnings = [
      "资金费率为单次结算预估值。OKX 按美元、Bybit 按单边 USDT 统计未平仓量，两者不可直接相加。清算只统计数据源覆盖场所。",
    ];
    if (!spot) warnings.push("缺少可核对的美元报价。");
    else if (spot.stale) warnings.push(!recent(spot.asOf, 5) ? "美元报价已超过 5 分钟，涨跌幅与报价来自同一历史快照。" : "WiseTicks 标记美元行情待更新，保留原报价时间。");
    if (!liquidation24h) warnings.push("暂时缺少 24 小时清算数据。");
    else if (liquidation24h.stale) warnings.push("清算统计已超过 15 分钟，更新时点与现货报价分开。");
    const lines = [`${symbol} · ${price}${change}${spot ? " · " + time(spot.asOf) : ""}（北京时间）`];
    if (usdtReference) {
      lines.push(`币安现货 USDT 参考价 ${usdtReference.priceUsdt} · ${time(usdtReference.checkedAt)} 检查`);
      warnings.push("USDT 参考价取自尚未收盘的 15 分钟 K 线，保留原计价币种。美元报价与涨跌幅未据此换算。");
    }
    if (liquidation24h?.totalUsd != null) {
      const amount = liquidation24h.totalUsd.toLocaleString("zh-CN", { maximumFractionDigits: 2 });
      lines.push(`已覆盖场所 24 小时清算 ${amount} 美元${liquidation24h.stale ? "（延迟）" : ""} · ${time(liquidation24h.asOf)}`);
    }
    for (const v of derivatives) {
      const rate = v.funding?.ratePct != null ? `资金费率 ${v.funding.ratePct}%（${time(v.funding.asOf)}${v.funding.stale ? "，延迟" : ""}）` : "费率缺失";
      const oi = v.openInterest
        ? `未平仓量 ${v.openInterest.value.toLocaleString("zh-CN", { maximumFractionDigits: 2 })} ${v.openInterest.currency}（${time(v.openInterest.asOf)}${v.openInterest.stale ? "，延迟" : ""}）`
        : "未平仓量缺失";
      if (v.status === "unavailable") lines.push(`${v.exchange} · 暂无可核对的合约数据`);
      else lines.push(`${v.exchange} · ${rate}，${oi}`);
      if (v.status !== "fresh") warnings.push(`${v.exchange} 合约数据缺失或待更新。`);
    }
    return {
      summary: lines.join("\n"),
      data: { symbol, spot, usdtReference, liquidation24h, derivatives,
        checkedAt: { market: market.checkedAt, derivatives: contracts.checkedAt } },
      asOf: spot?.asOf ?? null,
      sources: [
        { title: "WiseTicks · 加密市场", url: TICKS + "/crypto?view=market" },
        { title: `WiseTicks · ${symbol} 现货图表与衍生品`, url: `${TICKS}/crypto?view=analysis&asset=${symbol}` },
      ],
      warnings,
    };
  });
