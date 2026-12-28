import { z } from "zod";
import { TICKS, ToolError, defineTool, type ToolResult } from "./core";
import { row, rows, timestamp, validDate } from "./market-data";
import { ticks } from "./ticks";
import catalog from "./news-catalog.json";
import markets from "./market-catalog.json";

const channels = {
  main: "市场快讯", all: "全部频道", cz: "CZ 与何一", elon: "马斯克", earn: "理财提醒",
  binance: "币安公告", korea: "韩国交易所", pricechange: "价格异动", major: "重大行情", oi: "持仓量异动",
};
type Channel = keyof typeof channels;
const input = {
  view: z.enum(["headlines", "recent"]).default("headlines").describe("市场大事用 recent 联查近期标题，只接受 market 和 limit。单独检索用默认模式。"),
  market: z.enum(["all", "us", "crypto"]).default("all"),
  symbol: z.string().trim().regex(/^[a-zA-Z][a-zA-Z0-9.-]{0,9}$/).toUpperCase().optional()
    .describe("美股代码，或加密频道中的 BTC、ETH"),
  channel: z.enum(Object.keys(channels) as [Channel, ...Channel[]]).optional()
    .describe("Web3 频道，默认 main。币安公告 binance，韩国交易所 korea，重大行情 major，理财 earn"),
  query: z.string().trim().min(1).max(32).regex(/^[\p{L}\p{N}. _-]+$/u).optional()
    .describe("简短主题词。Web3 会将此关键词交给公开资讯源搜索，请勿传入用户原话或个人资料"),
  limit: z.number().int().min(1).max(20).default(6),
};
type Input = z.output<z.ZodObject<typeof input>>;
type Market = "us" | "crypto";
type Story = {
  market: Market; title: string; originalTitle?: string; excerpt?: string; source: string; url: string;
  publishedAt: string; symbols: string[]; channel: string; datePrecision?: "day";
};
type Feed = {
  market: Market; status: "fresh" | "stale" | "unavailable"; title: string; url: string;
  fetchedAt: string | null; checkedAt: string | null; latestPublishedAt: string | null;
  items: Story[];
};

function sourceUrl(value: unknown) {
  if (typeof value !== "string" || value.length > 2000 || !URL.canParse(value)) return;
  const url = new URL(value);
  if (url.protocol === "https:" && !url.username && !url.password && !url.port) return url.href;
}

const newest = (a: Story, b: Story) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
const day = 86400000;
const names = new Map(markets.companies.map(company => [company.symbol, company.name]));
function olderThan(time: string | null, age: number) {
  return !time || Date.now() - Date.parse(time) > age;
}

function stockNews({ query, symbol }: Input): Feed {
  const fetchedAt = timestamp(catalog.fetchedAt);
  const items: Story[] = [];
  for (const story of catalog.items) {
    const { title, titleZh, source, channel, symbols } = story;
    const publishedAt = story.datePrecision === "day" && validDate(story.publishedAt) ? story.publishedAt : timestamp(story.publishedAt);
    const url = sourceUrl(story.url);
    if (!url || !publishedAt || !fetchedAt || Date.parse(publishedAt) > Date.parse(fetchedAt)) continue;
    if (symbol && !symbols.includes(symbol)) continue;
    if (query && ![title, titleZh, ...symbols, ...symbols.map(s => names.get(s))].join(" ").toLowerCase().includes(query.toLowerCase())) continue;
    items.push({
      market: "us", channel, title: titleZh || title, originalTitle: titleZh ? title : undefined,
      symbols, url, publishedAt, source, datePrecision: story.datePrecision === "day" ? "day" : undefined,
    });
  }
  items.sort(newest);
  const latestPublishedAt = items[0]?.publishedAt ?? null;
  const old = olderThan(fetchedAt, day) || (latestPublishedAt && olderThan(latestPublishedAt, day));
  return {
    market: "us", title: "WiseTicks · 美股快讯", url: TICKS + "/stocks?view=news",
    fetchedAt, checkedAt: null, latestPublishedAt, items,
    status: !fetchedAt ? "unavailable" : old ? "stale" : "fresh",
  };
}

function text(value: unknown) {
  return typeof value === "string" ? value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "";
}

async function cryptoNews({ query, symbol, channel = "main" }: Input): Promise<Feed> {
  const filter = { ...(symbol && { coin: symbol }), ...(query && { query }) };
  const path = "/api/crypto/news?" + new URLSearchParams({ channel, limit: "20", ...filter });
  const params = new URLSearchParams({ view: "news", ...(channel !== "all" && { channel }), ...filter });
  const payload = row(await ticks<unknown>(path).catch(() => null));
  const data = row(payload.data);
  const fetchedAt = timestamp(payload.fetched_at);
  const checkedAt = timestamp(payload.checked_at);
  const items: Story[] = [];
  const seen = new Set<string>();
  for (const item of rows(data.items)) {
    const title = text(item.title);
    const url = sourceUrl(item.source_url) ?? sourceUrl(item.url);
    const publishedAt = timestamp(item.published_at);
    if (!title || !url || !publishedAt || seen.has(url)) continue;
    if (channel !== "all" && Array.isArray(item.channels) && item.channels.length && !item.channels.includes(channel)) continue;
    const symbols = Array.isArray(item.coins) ? item.coins.filter((v): v is string => typeof v === "string" && /^[a-z0-9]{1,16}$/i.test(v)).slice(0,15) : [];
    const body = text(item.text);
    if (symbol && !symbols.includes(symbol) && !(symbol === "BTC" ? /\bBTC\b|比特币/i : /\bETH\b|以太坊/i).test(body + " " + title)) continue;
    seen.add(url);
    const detail = body.startsWith(title) ? body.slice(title.length).trim() : body;
    items.push({
      market: "crypto", title: title.slice(0,400), source: text(item.source).slice(0,100) || "EquationNews",
      channel, symbols, publishedAt, url, excerpt: detail ? detail.slice(0,240) : undefined,
    });
  }
  items.sort(newest);
  const latestPublishedAt = items[0]?.publishedAt ?? null;
  // A recent HTTP 304 can update checked_at without a single new story.
  const failed = !Array.isArray(data.items) || (data.items.length > 0 && !items.length);
  const old = payload.status !== "fresh" || olderThan(checkedAt, 5 * 60000)
    || olderThan(fetchedAt, day) || (latestPublishedAt && olderThan(latestPublishedAt, day));
  return {
    market: "crypto", title: "WiseTicks · " + channels[channel], url: TICKS + "/crypto?" + params,
    status: failed ? "unavailable" : old ? "stale" : "fresh", fetchedAt, checkedAt, latestPublishedAt, items,
  };
}

async function marketNews(args: Input): Promise<ToolResult> {
  const { market, channel, symbol, limit } = args;
  if (args.view === "recent") {
    if (channel || symbol || args.query) throw new ToolError("近期市场背景只支持 market 和 limit，请去掉筛选条件。");
    return recentNews(market, limit);
  }
  if (market === "us" && channel) throw new ToolError("频道仅用于 Web3 快讯。");
  const cryptoSymbol = symbol === "BTC" || symbol === "ETH";
  if ((market === "crypto" || channel) && symbol && !cryptoSymbol) throw new ToolError("Web3 仅支持 BTC 或 ETH 代码筛选，可用关键词查其他主题。");
  const feeds: Feed[] = [];
  if (market === "us" || (market === "all" && !channel && !cryptoSymbol)) feeds.push(stockNews(args));
  if (market !== "us" && (!symbol || cryptoSymbol)) feeds.push(await cryptoNews(args));
  const warnings = ["区分消息原始发布时间和快照时间。同期报道只提供背景，无法单凭新闻判断价格涨跌原因。"];
  for (const feed of feeds) {
    if (feed.status === "unavailable") warnings.push(feed.title + " 暂时无法读取，未取得记录不表示没有消息。");
    else if (feed.status === "stale") warnings.push(feed.title + " 仅供历史参考，快照或消息较早，不能作为当前动态。");
    if (feed.market === "us") warnings.push("美股采用 WiseTicks 页面收录的标题快照，未包含外站新闻全文。");
    else if (channel === "binance" || channel === "korea" || channel === "earn") warnings.push("公告来自聚合频道，资格、时间及条款请核对交易所原公告。");
  }
  const items = feeds.flatMap(feed => feed.items).sort(newest).slice(0,limit);
  // Reserve one place for each matching market in an unfiltered two-market search.
  if (feeds.length === 2 && limit >= 2) {
    for (const feed of feeds) {
      if (feed.items.length && !items.some(item => item.market === feed.market)) items[items.length - 1] = feed.items[0];
    }
  }
  return {
    summary: feeds.map(feed => {
      const label = feed.status === "unavailable" ? "暂缺" : feed.status === "stale" ? "历史快照" : "已检查";
      const selected = items.filter(item => item.market === feed.market);
      const top = selected[0];
      return feed.title + "（" + label + "）" + (top ? " " + selected.length + " 条 · " + top.publishedAt + " " + top.title : feed.items.length ? " 本次未展示" : " 未取得匹配记录");
    }).join("\n"),
    data: { items, feeds: feeds.map(({items, ...feed}) => ({ ...feed, matched: items.length })) },
    asOf: feeds.length === 1 ? feeds[0].fetchedAt : null,
    sources: [...feeds.map(({title,url}) => ({title,url})), ...items.map(({title,url}) => ({ title, url }))],
    warnings,
  };
}

// The US endpoint reports age at collection, not an absolute publication time.
// Keep that precision even across the upstream 30-minute cache.
export async function recentNews(market: Input["market"], limit: number) {
  const [us, crypto] = await Promise.all([
    market !== "crypto" ? ticks<unknown>("/api/news").then(row).catch(() => row(null)) : undefined,
    market !== "us" ? cryptoNews({market: "crypto", view: "recent", limit}) : undefined,
  ]);
  type Item = { title: string; url: string; source: string; market: Market; ageHours?: number; publishedAt?: string };
  const items: Item[] = [];
  const seen = new Set<string>();
  const warnings: string[] = [];
  const feeds: {market: Market; status: Feed["status"]; source: string; checkedAt?: string | null}[] = [];
  function add(item: Item) {
    if (seen.has(item.url) || seen.has(item.title)) return;
    seen.add(item.url);
    seen.add(item.title);
    items.push(item);
  }
  if (us) {
    const valid = rows(us.status==="stale" || us.status==="unavailable" ? [] : us.data).flatMap(item => {
      const title = text(item.title).slice(0, 400);
      const url = sourceUrl(item.link);
      const ageHours = item.age_hours;
      if (!title || !url || typeof ageHours !== "number" || !Number.isFinite(ageHours) || ageHours < 0) return [];
      return [{title, url, ageHours}];
    }).sort((a,b) => a.ageHours - b.ageHours);
    for (const item of valid) {
      if (item.ageHours < 23.5) add({...item, market: "us", source: "WiseTicks · Yahoo Finance RSS"});
    }
    if (items.length) {
      feeds.push({market: "us", status: "fresh", source: us.source === "cache" ? "cache" : "RSS"});
      warnings.push("美股 RSS 的 ageHours 是采集时距发布的约数，上游可缓存 30 分钟。");
    } else {
      const backup = stockNews({market: "us", view: "headlines", limit});
      if (backup.status === "fresh") for (const {title,url,source,publishedAt,datePrecision} of backup.items) {
        if (!datePrecision && !olderThan(publishedAt,day)) add({market:"us", title,url,source,publishedAt});
      }
      feeds.push({market:"us", status:items.length ? "fresh" : valid.length || backup.status==="stale" ? "stale" : "unavailable",
        source: "快照", checkedAt:backup.fetchedAt});
      warnings.push(items.length ? "美股 RSS 暂缺近期标题，已使用有时间记录的站内快照。" : "美股快讯暂缺可核实的近期标题，已排除旧快照。");
    }
  }
  if (crypto) {
    feeds.push({market:"crypto",status:crypto.status,source:crypto.title,checkedAt:crypto.checkedAt});
    if (crypto.status !== "fresh") warnings.push("加密快讯过期或不可用，未列入近期背景。");
    else for (const {title,url,source,publishedAt} of crypto.items) {
      if (!olderThan(publishedAt,day)) add({market:"crypto",title,url,source,publishedAt});
    }
  }
  const selected = items.slice(0, limit);
  const other = items.find(item => item.market !== selected[0]?.market);
  if (other && limit >= 2 && !selected.includes(other)) selected[limit - 1] = other;
  return {
    summary: selected.length ? "近期快讯仅供背景参考，不能据此判断涨跌原因。" : "暂缺可核实的近期快讯。",
    data: {feeds, items:selected}, warnings,
    sources: [
      ...selected.map(({title,url}) => ({title,url})),
      ...(us ? [{title:"WiseTicks · 市场快讯",url:TICKS+"/api/news"}] : []),
      ...(crypto ? [{title:crypto.title,url:crypto.url}] : []),
    ],
  };
}

export const newsTool = defineTool("get_market_news", "美股快讯与 Web3 公告",
  "查 WiseTicks 美股标题快照、加密快讯和交易所公告。按发布时间排序，区分更新时间、历史快照和缺数。先看 feeds 的状态和日期，转述时附上原始出处。",
  input, { market: "us", symbol: "NVDA", limit: 3 }, marketNews);
