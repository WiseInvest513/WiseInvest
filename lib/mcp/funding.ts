import { cryptoNotice, evidence, journeys, products, type ProductId, type Segment } from "@/app/roadmap/fund-flow/network";
import { routes, type Route } from "@/app/roadmap/fund-flow/routes";
import { getArticleIdByPath, getArticleRoute } from "@/lib/article-routes";
import { requiresLoginForContent } from "@/lib/content-access";
import { fundHref, fundMapPath, fundMenu, fundRoutes, type FundRouteId } from "@/lib/fund-flow-menu";
import { matchPlatformNames, normalizeProductTerm } from "@/lib/platform-identities";
import { getPlatformReview } from "@/lib/platform-reviews";
import { platforms } from "@/lib/platforms";
import { WISE } from "./core";
import { publicArticles } from "./public-articles";

type Link = { title: string; url: string };
type Guide = Link & { id: string; published: string; updated?: string };
type FundingPath = Link & {
  id: FundRouteId | "checklist";
  summary: string;
  articles: Guide[];
  checkpoints?: string[];
  source?: Link;
  legs?: {
    from: string; to: string; method: string; kind: Segment["kind"]; evidence: string;
    detail: string; articleId: string; url: string; source?: Link;
  }[];
  platformReviews?: { name: string; checkedAt: string; scope: string; sources: Link[] }[];
};

// The network and the product directory use different IDs for a few of the same accounts.
const platformIds: Partial<Record<ProductId, string>> = {
  hsbc: "hsbc-hk", za: "za-bank", starry: "starryblu", stocks: "stockcoin",
  biya: "biyapay", safe: "safepal", fiat: "safepal",
};
const platformId = (id: ProductId) => platformIds[id] ?? id;
const movement = /出入金|入金|出金|资金(?:地图|周转|路径|路线|流转|进出)|汇款|汇出|汇回|汇入|电汇|转账|转入|转出|转到|转至|划转|充值|提现|提款|提币|转币|跨境支付通|跨境理财通|回程核对|qdii.*(?:赎回|申购)|edda|sepa|swift|→/;
const withdrawal = /出金|提现|提款|汇回|赎回/;
const checklists = [
  ["salary", /工资|薪酬/], ["tuition", /学费/], ["connect", /理财通/],
  ["qdii", /qdii/], ["home", /北向|汇回内地|回大陆|回内地/], ["living", /生活费|南向/],
] as const;

// Sample independent segments in a broad answer. A product query can retrieve the full evidence.
const examples: Record<FundRouteId, string[]> = {
  broker: ["wise-ibkr", "za-ibkr"], hk: ["za-edda", "ifast-wire"],
  kraken: ["kraken-za", "hsbc-kraken", "wise-kraken", "binance-kraken"],
  exchange: ["okx-bitget", "biya-za"], wallet: ["fiat-ccb", "fiat-ibkr"],
  banks: ["mainland-hsbc", "mainland-bochk"],
};
const keyOf = (leg: Segment) => leg.from + "-" + leg.to;

function namedAccounts(text: string) {
  const ids = new Set(matchPlatformNames(platforms, text).map(p => p.slug));
  if (/兴业银行/.test(text)) ids.add("cib");
  if (/建设银行|建行(?!亚洲)/.test(text)) ids.add("ccb");
  return ids;
}

// The HK map has explicit bank → instruction and instruction → broker legs.
// These are the only two intermediate steps to match, not a general graph traversal.
function hkInstructions(start: Set<string>, end: Set<string>) {
  return (["wire", "edda"] as const).filter(step =>
    journeys.hk.legs.some(leg => leg.to === step && start.has(platformId(leg.from))) &&
    journeys.hk.legs.some(leg => leg.from === step && end.has(platformId(leg.to))));
}

function guidesFor(ids: Iterable<string>): Guide[] {
  const catalog = publicArticles();
  return [...ids].flatMap(key => {
    const a = catalog.get(key);
    return a ? [{ id: a.id, title: a.title, url: WISE + getArticleRoute(a), published: a.date, updated: a.updated }] : [];
  });
}

function checklist(route?: Route, back = false): FundingPath {
  const url = new URL(fundHref("checklist"), WISE);
  const title = fundMenu.find(item => item.id === "checklist")!.label;
  if (!route) return {
    id: "checklist", title, url: url.href, articles: [],
    summary: "按资金来源和真实用途分别核对办理条件、收付款资格、币种、费用和到账记录。各项用途相互独立，生活及留学购汇不能转作境外证券投资。",
    checkpoints: routes.map(item => item.purpose),
  };
  url.searchParams.set("route", route.id);
  const reverse = back && route.reversal;
  if (reverse) url.searchParams.set("direction", "back");
  const guide = getArticleIdByPath(route.guide.href);
  return {
    id: "checklist", title: [route.purpose, route.reversal?.labels[reverse ? 1 : 0]].filter(Boolean).join(" · "),
    url: url.href, summary: route.condition, articles: guide ? guidesFor([guide]) : [],
    checkpoints: (reverse || route).steps.map(step => step.title + " · " + step.check),
    source: { title: route.source.title, url: route.source.href },
  };
}

function network(id: FundRouteId, selected: Segment[], focused: boolean): FundingPath {
  const scene = journeys[id];
  const legs = selected.map(leg => ({
    from: products[leg.from].name, to: products[leg.to].name,
    method: leg.method, kind: leg.kind, evidence: evidence[leg.kind], detail: leg.detail,
    articleId: leg.article, url: WISE + fundHref(id, keyOf(leg)),
    source: leg.source && { title: leg.source[0], url: leg.source[1] },
  }));
  const accounts = new Set(selected.flatMap(leg => [platformId(leg.from), platformId(leg.to)]));
  const related = focused ? platforms.filter(platform => accounts.has(platform.slug)) : [];
  const articleIds = new Set([...selected.map(leg => leg.article), ...related.map(p => p.mainArticleId)]);
  // A product review covers only its named topic. No publication or update date verifies a transfer.
  const platformReviews = related.flatMap(platform => {
    const review = getPlatformReview(platform.slug);
    return review ? [{ name: platform.name, checkedAt: review.checkedAt, scope: review.scope,
      sources: review.sources.map(s => ({ title: s.label, url: s.url })) }] : [];
  });
  return {
    id, title: fundRoutes.find(route => route.id === id)!.tab,
    url: legs[0].url, summary: focused ? legs[0].detail : scene.scope,
    legs, articles: guidesFor(articleIds),
    platformReviews: platformReviews.length ? platformReviews : undefined,
    source: ["kraken", "exchange", "wallet"].includes(id) ? { title: "境内监管说明", url: cryptoNotice } : undefined,
  };
}

export function fundingFor(query: string, limit = 6): FundingPath[] {
  const text = normalizeProductTerm(query);
  if (!text || limit < 1 || requiresLoginForContent(fundMapPath)) return [];

  // C2C has guides, but no C2C edge in this map. Keep an independent question about other routes.
  const peer = /c2c|p2p|冻卡|冻结银行卡|场外买卖/;
  const topic = text.replace(/(?:除了?\s*(?:c2c|p2p)|(?:c2c|p2p)\s*(?:以外|之外))/g, " ")
    .split(/[，,。？?；;]|以及|(?:和|及)\s*(?=c2c|p2p)/).filter(part => !peer.test(part)).join(" ");
  if (peer.test(text) && !/哪些|方式|其他|还有|除了|渠道|路线|地图|周转|体系|比较|怎么|如何/.test(topic)) return [];
  const ids = namedAccounts(topic);
  if (!movement.test(topic) && !(ids.size > 1 && /到|至/.test(topic))) return [];
  // The directory returns catalogue order, not the order the user named the accounts.
  const direction = ids.size === 2 && topic.match(/^(.+?)(?:到(?!账)|至|→|转入|汇入|汇给)(.+)$/);
  const start = direction ? namedAccounts(direction[1]) : new Set<string>();
  const end = direction ? namedAccounts(direction[2]) : new Set<string>();
  const directed = start.size === 1 && end.size === 1;
  const instructions = directed ? hkInstructions(start, end) : [];

  const results: FundingPath[] = [];
  const out = (withdrawal.test(topic) && !/出入金|入出金|入金/.test(topic)) ||
    (directed && start.has("ibkr") && end.has("wise"));
  const deposit = !/出金|出入金|入出金|提币|提现/.test(topic) && /入金|充值/.test(topic);
  const ibkr = (ids.has("ibkr") && [...ids].every(id => id === "ibkr" || id === "wise"))
    || (out && !ids.size && /券商|美股/.test(topic) && !/港资|港股|境内/.test(topic));
  const purpose = ibkr ? "ibkr" : checklists.find(([, pattern]) => pattern.test(topic))?.[0];
  if (purpose) {
    const route = routes.find(r => r.id === purpose);
    if (route) results.push(checklist(route, out));
    if (purpose !== "ibkr" || out) return results;
  }

  if (out && /券商|证券|bbae|嘉信|复星|腾达|盈透|ibkr/.test(topic)) return [];
  const cashOut = out && /卖[币u]|交易所|加密|虚拟币|usdt|法币|海妖|kraken|币安|binance|okx|欧易|bitget/.test(topic);
  const category: FundRouteId[] = cashOut ? ["kraken"]
    : /港资券商|港股券商|edda/.test(topic) ? ["hk"]
    : /美资券商|美股券商/.test(topic) ? ["broker"]
    : /券商|证券/.test(topic) ? ["broker", "hk"]
    : /交易所|加密|链上|usdt|提币|转币/.test(topic) ? ["kraken", "exchange", "wallet"]
    : /钱包|usdc/.test(topic) ? ["wallet"]
    : /港卡|港银/.test(topic) && deposit ? ["broker", "hk"]
    : /港卡|港银|生活费|跨境支付通/.test(topic) ? ["banks"]
    : /sepa|swift/.test(topic) ? ["kraken"] : [];
  const overview = !ids.size && !category.length;
  if (overview) {
    if (/汇款|回程核对/.test(topic)) return [checklist()];
    if (/开户后.*入金|银行入金/.test(topic)) return [checklist()];
    if (!/出入金|入出金|资金|入金.+出金|出金.+入金/.test(topic)) return [];
    results.push(checklist());
    category.push("broker", "kraken", "hk", "exchange", "wallet", "banks");
  }
  const catalog = publicArticles();
  const recipient = deposit && ["binance", "kraken", "okx", "bitget", "ibkr", "fosun", "tengda", "bbae", "schwab"]
    .some(key => ids.has(key));
  for (const id of ids.size ? fundRoutes.map(r => r.id) : category) {
    if (results.length >= limit) break;
    if (ids.size === 1 && /券商|证券/.test(topic) && !["broker", "hk", "wallet"].includes(id)) continue;
    const scene = journeys[id];
    const selected = scene.legs.filter(leg => {
      if (!catalog.has(leg.article)) return false;
      if (overview) return examples[id].includes(keyOf(leg));
      if (cashOut && (leg.article !== "kraken-bank-withdrawal" || leg.from !== "kraken")) return false;
      if (!ids.size) return id !== "kraken" || leg.from !== "mainland";
      const from = platformId(leg.from), to = platformId(leg.to);
      if (ids.size === 1) {
        if (recipient) return ids.has(to);
        return ids.has(from) || ids.has(to);
      }
      if (id === "hk" && instructions.some(step => (leg.to === step && start.has(from)) ||
          (leg.from === step && end.has(to)))) return true;
      // Only expose explicitly directed segments. Never infer a reverse or bridge missing links.
      if (directed) return start.has(from) && end.has(to);
      return ids.has(from) && ids.has(to) && from !== to;
    });
    if (!selected.length) continue;
    // Keep missing bank receipts alongside the corresponding withdrawal preview.
    const segments = selected.flatMap(first => [first, ...scene.legs.filter(leg => leg.kind === "pending" &&
      !selected.includes(leg) && first.to === leg.from && first.article === leg.article)]);
    results.push(network(id, segments, !!ids.size || cashOut));
  }
  return results.slice(0, limit);
}
