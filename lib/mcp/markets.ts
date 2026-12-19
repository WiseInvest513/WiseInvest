import { z } from "zod";
import { getArticleRoute } from "../article-routes";
import { defineTool, TICKS, ToolError, WISE, type ToolResult } from "./core";
import { finite, row, rows, snapshot, timestamp, validDate } from "./market-data";
import catalog from "./market-catalog.json";
import { cryptoMarket } from "./market-crypto";

const stockSymbol = z.string().trim().max(10).regex(/^[a-zA-Z]+(?:[.-][a-zA-Z]+)?$/).toUpperCase()
  .describe("美股代码，如 NVDA、AMD、AVGO");
const industry = z.enum(["ai_chip", "memory", "robotics", "commercial_space", "nuclear_fuel"])
  .describe("依次为 AI、存储、机器人、商业航天和核电");
const nyDate = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" });
export const companyResearch = new Map(Object.entries({
  AAPL: "apple-business-earnings", ADBE: "adobe-business-earnings", AMZN: "amazon-business-earnings",
  AVGO: "broadcom-business-earnings", COST: "costco-business-earnings", GOOGL: "alphabet-business-earnings",
  META: "meta-business-earnings", MSFT: "microsoft-ai-earnings", MU: "micron-business-earnings",
  NVDA: "nvidia-business-earnings", TSLA: "tesla-business-earnings",
  AMD: "ai-capex-chain-map", ORCL: "ai-capex-chain-map",
}));
const articleUrl = (id: string) => WISE + getArticleRoute({ id });
const chainSource = (id: string, label: string) => ({
  title: `WiseTicks · ${label}`, url: `${TICKS}/stocks?view=sectors&sector=${id}`,
});

function getIndustryChain(id: string, symbol?: string): ToolResult {
  const item = catalog.industries.find(i => i.id === id);
  if (!item) throw new ToolError("暂未收录该产业链。");
  const members = new Map(item.members.map(m => [m.id, m]));
  const focus = item.members.find(m => m.symbol === symbol);
  if (symbol && !focus) throw new ToolError(`${item.label}目录未收录 ${symbol}，可省略 symbol 查看已列出的环节和公司。`);
  const stages = item.stages
    .filter(stage => !focus || stage.companyIds.includes(focus.id))
    .map(({ companyIds, ...stage }) => ({
      ...stage, companies: companyIds.map(key => {
        const { symbol, name } = members.get(key)!;
        return { symbol, name };
      }),
    }));
  const relationships = focus && id === "ai_chip" ? catalog.relationships
    .filter(r => r.from === focus.id || r.to === focus.id)
    .map(r => ({ ...r, from: members.get(r.from)?.name, to: members.get(r.to)?.name })) : [];
  const sources = [chainSource(id, item.label)];
  if (id === "ai_chip") sources.push({ title: "Wise Invest · AI 产业链研究", url: articleUrl("ai-capex-chain-map") });
  const stageNames = stages.map(s => s.title).join(" / ");
  return {
    summary: focus
      ? `${focus.name}（${symbol}）· ${item.label}\n${focus.role}\n${stageNames ? "相关环节包括" + stageNames : "目录尚未细分其所在环节"}。`
      : `${item.label}收录 ${item.members.length} 家主体，分为 ${stages.length} 个环节。\n${stageNames}。`,
    data: {
      industry: id, title: item.label, importedOn: catalog.importedOn, directoryCount: item.members.length,
      stages, focus: focus ?? null, relationships,
    },
    sources,
    warnings: [
      "目录按业务角色整理，导入日并非各公司资料的统一截止日。只有附披露日期与出处的关系可用于核对具体合作。",
      ...(focus ? ["风险观察项为待验证的情形。合作记录只覆盖 AI 产业链已收录的原始披露，空列表不说明双方没有合作。"] : []),
    ],
  };
}

function quoteFor(symbol: string, value: unknown) {
  const q = row(row(value)[symbol]);
  const asOf = timestamp(q.asOf), price = finite(q.price);
  if (q.symbol !== symbol || !asOf || price === null || price <= 0 || q.currency !== "USD"
    || q.session !== "regular" || q.changeBasis !== "previous_close" || q.status === "unavailable") return null;
  return {
    priceUsd: price, changePct: finite(q.changePct), session: "regular", changeBasis: "previous_close",
    asOf, tradingDate: nyDate.format(new Date(asOf)), status: q.status === "cached" ? "cached" : "stale",
  };
}

const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
function fiscalMonth(period: string) {
  const [month, year] = period.split(" ");
  return Number(year) * 12 + months.indexOf(month);
}

function fiscalLabel(period: string) {
  const [month, year] = period.split(" ");
  return `${year} 年 ${months.indexOf(month) + 1} 月`;
}

function earningsFor(symbol: string, value: unknown, today: string) {
  const entry = rows(value).find(c => c.symbol === symbol && c.source === "Nasdaq" && c.basis === "provider-paired");
  const asOf = timestamp(entry?.lastSuccessAt);
  const through = asOf ? nyDate.format(new Date(asOf)) : today;
  const reports = rows(entry?.reports).flatMap(r => {
    if (!validDate(r.released) || r.released > through || typeof r.periodEnd !== "string"
      || !/^[A-Z][a-z]{2} \d{4}$/.test(r.periodEnd) || !months.includes(r.periodEnd.slice(0, 3))
      || fiscalMonth(r.periodEnd) > Number(r.released.slice(0, 4)) * 12 + Number(r.released.slice(5, 7)) - 1) return [];
    const eps = finite(r.eps), consensus = finite(r.consensus);
    return [{
      released: r.released, periodEnd: r.periodEnd, eps, consensus,
      surprisePct: eps !== null && consensus !== null ? finite(r.surprisePct) : null,
    }];
  }).sort((a, b) => b.released.localeCompare(a.released)).slice(0, 4);
  const [latest, prior] = reports;
  // Only describe movement in this provider's own sequential series. No
  // extrapolating four releases into GAAP earnings, year-over-year or P/E.
  const epsChangeQoQPct = latest && prior && latest.eps !== null && prior.eps !== null && prior.eps > 0
    && fiscalMonth(latest.periodEnd) - fiscalMonth(prior.periodEnd) === 3
    ? finite(+((latest.eps / prior.eps - 1) * 100).toFixed(2)) : null;
  const status = !reports.length ? "unavailable" : asOf && entry?.status === "available" ? "available" : "stale";
  return { status, asOf, reports, epsChangeQoQPct };
}

function upcomingReleases(value: unknown, today: string) {
  return rows(value).flatMap(day => {
    const asOf = timestamp(day.lastSuccessAt);
    if (!asOf || !validDate(day.date) || day.date < today || day.status === "unavailable") return [];
    return rows(day.events).flatMap(event => {
      if (event.eventType !== "release" || event.date !== day.date || !validDate(event.date)
        || typeof event.symbol !== "string") return [];
      return [{
        symbol: event.symbol, date: event.date, timezone: "America/New_York",
        session: event.session === "before" || event.session === "after" ? event.session : "unknown",
        confirmation: event.confirmation === "confirmed" ? "confirmed" : "estimated",
        status: day.status === "available" ? "available" : "stale", asOf,
      }];
    });
  }).sort((a, b) => a.date.localeCompare(b.date));
}

async function companies(symbols: string[]): Promise<ToolResult> {
  if (new Set(symbols).size !== symbols.length) throw new ToolError("请提供不同的美股代码。");
  const [quotes, results, calendar] = await Promise.all([
    snapshot("/api/market/stock-quotes?symbols=" + symbols.join(",")),
    snapshot("/api/market/earnings-results"),
    snapshot("/api/market/earnings-calendar"),
  ]);
  const today = nyDate.format();
  const upcoming = upcomingReleases(calendar.data.coverage, today);
  const sources = new Map<string, string>();
  const warnings = [
    "股价为美元常规时段快照，涨跌幅相对前收盘。财报日期按美东时间，空值表示日历未提供可核对的后续发布日。",
    "Nasdaq 配对 EPS 和预期未逐项注明 GAAP 或调整后口径。预期差沿用来源值，环比只用相邻财季及正基数。缺少同口径市盈率和营收同比，风险项仅供后续核对。",
  ];
  const entries = symbols.map(symbol => {
    const profile = catalog.companies.find(c => c.symbol === symbol);
    const sector = catalog.industries.find(i => i.members.some(m => m.symbol === symbol));
    const member = sector?.members.find(m => m.symbol === symbol);
    const quote = quoteFor(symbol, quotes.data.quotes);
    const earnings = earningsFor(symbol, results.data.companies, today);
    const nextRelease = upcoming.find(e => e.symbol === symbol && e.date > (earnings.reports[0]?.released ?? "")) ?? null;
    const researchId = companyResearch.get(symbol);
    const researchUrl = researchId ? articleUrl(researchId) : null;
    if (profile || quote || earnings.reports.length || nextRelease) {
      sources.set(`${TICKS}/stocks?view=companies&symbol=${symbol}&tab=earnings`, `WiseTicks · ${symbol} 公司与财报`);
    }
    if (researchUrl) sources.set(researchUrl, researchId === "ai-capex-chain-map" ? "Wise Invest · AI 产业链研究" : `Wise Invest · ${symbol} 公司研究`);
    if (sector) {
      const { title, url } = chainSource(sector.id, sector.label);
      sources.set(url, title);
    }
    const gaps = [
      !quote ? "行情缺失" : quote.status === "stale" ? "行情待更新" : "",
      earnings.status === "unavailable" ? "缺少财报" : earnings.status === "stale" ? "财报快照待更新" : "",
      nextRelease?.status === "stale" ? "日程待更新" : "",
    ].filter(Boolean);
    if (gaps.length) warnings.push(`${symbol} ${gaps.join("、")}。`);
    return {
      symbol, name: profile?.name ?? member?.name ?? null, sector: profile?.sector ?? null,
      products: profile?.products ?? member?.products ?? [], industry: sector?.id ?? null,
      role: member?.role ?? null, riskWatch: member?.riskWatch ?? [], quote, earnings, nextRelease,
      peRatio: null, revenueGrowthYoYPct: null, researchUrl,
    };
  });
  if (!sources.size) throw new ToolError("未查到这些代码的公司档案或公开快照，请检查美股代码或稍后再试。");
  sources.set(`${TICKS}/stocks/earnings`, "WiseTicks · 财报日历和结果");
  if (entries.some(c => !c.researchUrl)) sources.set(articleUrl("us-earnings-reading"), "Wise Invest · 美股财报阅读指南");
  const comparison = symbols.length > 1;
  const first = entries[0];
  const sameQuoteDate = entries.every(c => !!c.quote && c.quote.tradingDate === first.quote?.tradingDate);
  const sameFiscalMonth = entries.every(c => !!c.earnings.reports[0] && c.earnings.reports[0].periodEnd === first.earnings.reports[0]?.periodEnd);
  if (comparison && !sameQuoteDate) warnings.push("行情日期不同或有缺口，不作同一交易日比较。");
  if (comparison && !sameFiscalMonth) warnings.push("各公司财季末月份不同或有缺口，请按各自报告期阅读。");
  const summary = entries.map(({ symbol, name, quote, earnings, nextRelease }) => {
    const r = earnings.reports[0];
    const price = quote ? `${quote.tradingDate} ${quote.priceUsd} 美元${quote.status === "stale" ? "（历史快照）" : ""}` : "无行情";
    const eps = r ? `截至 ${fiscalLabel(r.periodEnd)} 的财季 EPS ${r.eps ?? "缺失"}，预期 ${r.consensus ?? "缺失"}` : "缺少 EPS 记录";
    if (comparison) return `${symbol} · ${price} · ${eps}`;
    const next = nextRelease ? `${nextRelease.confirmation === "estimated" ? "预计" : "已确认"} ${nextRelease.date} 发布财报（美东）` : "日历尚无后续财报日期";
    return `${name ?? ""} ${symbol} · ${price}\n${eps}${r ? "，发布于 " + r.released : ""}。\n${next}。`.trim();
  }).join("\n");
  const dates = { taxonomyUpdated: catalog.taxonomyUpdated, industryImportedOn: catalog.importedOn };
  return {
    summary,
    data: comparison ? { companies: entries, sameQuoteDate, sameFiscalMonth, ...dates } : { ...first, ...dates },
    asOf: comparison ? (sameQuoteDate ? first.quote?.tradingDate : null) : first.quote?.asOf ?? first.earnings.asOf,
    sources: Array.from(sources, ([url, title]) => ({ title, url })), warnings,
  };
}

export const marketTools = [
  defineTool("get_company", "美股公司档案", "查询业务、常规时段行情、近四期 EPS 与市场预期、财报发布日，以及已有的主站研究入口。",
    { symbol: stockSymbol }, { symbol: "NVDA" }, args => companies([args.symbol])),
  defineTool("compare_companies", "美股公司对比", "并列 2–5 家公司的行情日期、财季、EPS 与预期、环比变化和风险观察项。缺少同口径市盈率或营收同比时返回空值。",
    { symbols: z.array(stockSymbol).min(2).max(5) }, { symbols: ["NVDA", "AMD", "AVGO"] }, args => companies(args.symbols)),
  defineTool("get_industry_chain", "产业链与公司角色", "查看五条产业链的环节、瓶颈和参与公司，可按代码查看具体角色与风险观察项。AI 产业链含部分原始披露。",
    { industry, symbol: z.string().trim().max(16).regex(/^[a-zA-Z0-9]+(?:[.-][a-zA-Z0-9]+)?$/).toUpperCase().optional()
      .describe("可选，产业目录中的公司代码，如 NVDA 或 000660.KS") },
    { industry: "ai_chip" }, args => getIndustryChain(args.industry, args.symbol)),
  cryptoMarket,
];
