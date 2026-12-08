import { cache } from "react";

const TICKS_SITE = "https://www.wise-etf.com";
const QUOTE_SOURCE = "Yahoo Finance";
type SnapshotStatus = "fresh" | "stale" | "unavailable";
type JsonRecord = Record<string, unknown>;

export const homeCryptoLinks = {
  market: `${TICKS_SITE}/crypto?view=market`,
  news: `${TICKS_SITE}/crypto?view=news`,
};

export type HomeCryptoAsset = {
  symbol: "BTC" | "ETH";
  name: string;
  href: string;
  newsHref: string;
  priceUsd: number | null;
  changePct: number | null;
  changeBasis: "previous_close";
  asOf: string | null;
  status: SnapshotStatus;
  source: string;
};

export type HomeCryptoNews = {
  id: string;
  title: string;
  href: string;
  sourceUrl: string;
  publishedAt: string;
  coins: string[];
};

export type HomeCryptoOverview = {
  assets: HomeCryptoAsset[];
  news: HomeCryptoNews[];
  marketStatus: SnapshotStatus | "partial";
  newsStatus: SnapshotStatus;
  newsAsOf: string | null;
  newsSource: string;
  usingFallback: boolean;
};

function record(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? value as JsonRecord : {};
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function timestamp(value: unknown, now: number): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(value)) return null;
  const day = value.slice(0, 10), parsedDay = new Date(`${day}T00:00:00Z`);
  if (!Number.isFinite(parsedDay.getTime()) || parsedDay.toISOString().slice(0, 10) !== day) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) && time <= now + 60_000 ? value : null;
}

function safeSourceUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2000) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

function toOverview(btcPayload?: unknown, ethPayload?: unknown, newsPayload?: unknown): HomeCryptoOverview {
  const now = Date.now(), feed = record(newsPayload), newsData = record(feed.data);
  const assets: HomeCryptoAsset[] = (["BTC", "ETH"] as const).map(symbol => {
    const snapshot = record(symbol === "BTC" ? btcPayload : ethPayload), row = record(snapshot.data);
    const asOf = timestamp(row.as_of, now), price = finite(row.price);
    const hasSnapshot = asOf !== null && price !== null && price > 0
      && row.symbol === symbol && row.currency === "USD" && row.change_basis === "previous_close";
    const status: SnapshotStatus = !hasSnapshot ? "unavailable"
      : snapshot.status === "available" && now - Date.parse(asOf) <= 30 * 60_000 ? "fresh" : "stale";
    return {
      symbol, name: symbol === "BTC" ? "比特币" : "以太坊",
      href: `${TICKS_SITE}/crypto?view=analysis&asset=${symbol}`,
      newsHref: `${homeCryptoLinks.news}&coin=${symbol}`,
      priceUsd: status === "fresh" ? price : null,
      changePct: status === "fresh" ? finite(row.change_pct) : null,
      changeBasis: "previous_close",
      asOf, status, source: QUOTE_SOURCE,
    };
  });
  const newsAsOf = timestamp(feed.fetched_at, now);
  const rawNews = Array.isArray(newsData.items) ? newsData.items : [];
  const news: HomeCryptoNews[] = [];
  const seen = new Set<string>();
  for (const item of rawNews) {
    const row = record(item);
    const sourceUrl = safeSourceUrl(row.source_url) ?? safeSourceUrl(row.url);
    const publishedAt = timestamp(row.published_at, now);
    const id = typeof row.id === "string" ? row.id : "";
    const title = typeof row.title === "string" ? row.title.trim() : "";
    if (!id || seen.has(id) || !title || !sourceUrl || !publishedAt || now - Date.parse(publishedAt) > 30 * 86400_000) continue;
    seen.add(id);
    news.push({ id, title, sourceUrl, publishedAt,
      href: `${homeCryptoLinks.news}&query=${encodeURIComponent(title.slice(0, 80))}`,
      coins: Array.isArray(row.coins) ? row.coins.filter((coin): coin is string => typeof coin === "string" && /^[A-Z0-9]{1,12}$/.test(coin)).slice(0, 4) : [],
    });
    if (news.length === 3) break;
  }
  const marketStatus = assets.every(row => row.status === "fresh") ? "fresh"
    : assets.some(row => row.status === "fresh") ? "partial"
      : assets.some(row => row.status === "stale") ? "stale" : "unavailable";
  const newsStatus = !newsAsOf || !Array.isArray(newsData.items) ? "unavailable"
    : feed.status === "fresh" && now - Date.parse(newsAsOf) <= 10 * 60_000 ? "fresh" : "stale";
  return { assets, news, marketStatus, newsStatus, newsAsOf, newsSource: "EquationNews", usingFallback: marketStatus !== "fresh" || newsStatus !== "fresh" };
}

export const homeCryptoFallback = toOverview();

async function readSnapshot(path: string): Promise<unknown> {
  try {
    const response = await fetch(`${TICKS_SITE}/api/${path}`, {
      headers: { Accept: "application/json" }, credentials: "omit",
      next: { revalidate: 60 }, signal: AbortSignal.timeout(1800),
    });
    if (!response.ok) return undefined;
    return await response.json();
  } catch { return undefined; }
}

// Existing per-asset daily snapshots (about 6 KB each), not the 494 KB market universe.
// Prices are USD; changes compare with the provider's previous close, not rolling 24h.
// The browser receives two assets and at most three headlines, without candles or polling.
export const getHomeCryptoOverview = cache(async function getHomeCryptoOverview() {
  const [btc, eth, news] = await Promise.all([
    readSnapshot("market/charts/BTC?period=1d"), readSnapshot("market/charts/ETH?period=1d"),
    readSnapshot("crypto/news?channel=main&limit=3"),
  ]);
  return toOverview(btc, eth, news);
});
