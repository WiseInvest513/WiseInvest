import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader, loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { fundingFor } = load("lib/mcp/funding.ts");
const { WISE } = load("lib/mcp/core.ts");
const { fundMapPath, fundMenu, fundSelection } = load("lib/fund-flow-menu.ts");
const { journeys, evidence } = load("app/roadmap/fund-flow/network.ts");
const { routes } = load("app/roadmap/fund-flow/routes.ts");
const { getArticleIdByPath } = load("lib/article-routes.ts");
const { requiresLoginForContent } = load("lib/content-access.ts");
const { publicArticles } = load("lib/mcp/public-articles.ts");

test("the funding overview links to the public map, independent examples and canonical guides", () => {
  const query = "2026 年还有什么方式可以进行资金出入金？这整套体系，以及资金出入金 C2C 安不安全？";
  const paths = fundingFor(query, 7);
  assert.deepEqual(new Set(paths.map(p => p.id)), new Set(fundMenu.map(p => p.id)));
  assert.deepEqual(paths[0].checkpoints, routes.map(r => r.purpose));
  assert.deepEqual(fundingFor(query, 3).map(p => p.id), ["checklist", "broker", "kraken"]);
  assert.equal(fundingFor("除了 C2C 还有哪些出入金方式？", 1)[0].id, "checklist");
  assert.deepEqual(fundingFor(query, 0), []);
  const kinds = new Set();
  for (const path of paths) {
    const target = new URL(path.url);
    assert.equal(target.origin, WISE);
    assert.equal(target.pathname, fundMapPath);
    assert.equal(requiresLoginForContent(path.url), false);
    assert.equal(fundSelection(target.searchParams).id, path.id);
    assert.ok(path.title && path.summary);
    for (const leg of path.legs ?? []) {
      const url = new URL(leg.url);
      assert.equal(url.origin, WISE);
      assert.equal(fundSelection(url.searchParams).id, path.id);
      const original = journeys[path.id].legs.find(l => l.from + "-" + l.to === url.searchParams.get("leg"));
      assert.equal(leg.articleId, original.article);
      assert.equal(leg.detail, original.detail);
      assert.equal(leg.evidence, evidence[original.kind]);
      assert.ok(path.articles.some(a => a.id === leg.articleId));
      kinds.add(leg.kind);
    }
    for (const guide of path.articles) {
      const url = new URL(guide.url);
      assert.equal(url.origin, WISE);
      assert.equal(getArticleIdByPath(url.pathname), guide.id);
      const article = publicArticles().get(guide.id);
      assert.equal(guide.title, article.title);
      assert.equal(guide.updated, article.updated);
      assert.ok(Object.keys(guide).every(key => ["title", "id", "url", "published", "updated"].includes(key)));
    }
  }
  assert.deepEqual(kinds, new Set(Object.keys(evidence)));
});

test("a C2C question alone, product registration and unrelated searches do not imply a map route", () => {
  for (const query of ["资金出入金 C2C 安不安全？", "资金出入金，C2C 安全吗？", "币安 P2P 入金",
    "C2C 交易后会冻卡吗？", "C2C 有哪些出金方式？", "币安注册", "查财报", "Gate 入金", ""]) {
    assert.deepEqual(fundingFor(query), [], query);
  }
});

test("a direction is never inferred from catalogue order or by reversing an example", () => {
  for (const [query, key, kind] of [
    ["汇丰香港能转到海妖吗？", "hsbc-kraken", "pending"],
    ["从 Wise 转到 Kraken", "wise-kraken", "blocked"],
    ["币安转到海妖", "binance-kraken", "record"],
    ["欧易提币到 Bitget", "okx-bitget", "guide"],
    ["众安银行入金盈透", "za-ibkr", "record"],
    ["SafePal 提现到建行", "fiat-ccb", "record"],
  ]) {
    const [match, extra] = fundingFor(query);
    assert.equal(extra, undefined, query);
    assert.equal(new URL(match.url).searchParams.get("leg"), key);
    assert.equal(match.legs[0].kind, kind);
  }
  for (const reverse of ["海妖到汇丰", "iFAST 到海妖", "Bitget 转到 OKX", "众安转到海妖"]) {
    assert.deepEqual(fundingFor(reverse), [], reverse);
  }
});

test("a broker instruction joins only its own bank and broker, without adding exchange routes", () => {
  for (const [query, keys] of [["众安到复星", ["za-edda", "edda-fosun"]], ["iFAST 到复星", ["ifast-wire", "wire-fosun"]]]) {
    const [path] = fundingFor(query);
    assert.deepEqual(path.legs.map(leg => new URL(leg.url).searchParams.get("leg")), keys);
  }
  assert.deepEqual(fundingFor("iFAST 到腾达"), []);
  assert.deepEqual(fundingFor("Wise 入金券商").map(p => p.id), ["broker"]);
  assert.deepEqual(fundingFor("币安提现到银行"), []);
});

test("bank cash-out keeps the preview and missing receipt together with scoped checks", () => {
  for (const query of ["卖币提现后，怎么确认银行实际到账？", "Kraken 出金", "海妖提现到众安"]) {
    const paths = fundingFor(query);
    assert.deepEqual(paths.map(p => p.id), ["kraken"]);
    assert.deepEqual(paths[0].legs.slice(0, 2).map(l => l.kind), ["guide", "pending"]);
    assert.ok(paths[0].legs.every(l => l.articleId === "kraken-bank-withdrawal"));
    assert.ok(paths[0].platformReviews.some(r => r.checkedAt && r.scope && r.sources.length));
    assert.equal(paths[0].checkedAt, undefined);
    assert.ok(paths[0].articles.some(a => a.id === "kraken-guide"));
  }
});

test("only the checklist's documented reverse directions are available", () => {
  for (const [query, key] of [["券商出金", "ibkr"], ["IBKR 提款到 Wise", "ibkr"],
    ["跨境理财通汇回", "connect"], ["QDII 赎回", "qdii"]]) {
    const [path, extra] = fundingFor(query);
    assert.equal(extra, undefined);
    const params = new URL(path.url).searchParams;
    assert.equal(params.get("route"), key);
    assert.equal(params.get("direction"), "back");
    const route = routes.find(r => r.id === key);
    assert.equal(path.summary, route.condition);
    assert.ok(path.checkpoints[0].includes(route.reversal.steps[0].check));
    assert.equal(path.articles[0].url, WISE + route.guide.href);
    assert.equal(path.source.url, route.source.href);
  }
  assert.deepEqual(fundingFor("复星证券出金"), []);
  assert.deepEqual(fundingFor("港资券商出金"), []);
  assert.equal(new URL(fundingFor("香港汇款回内地")[0].url).searchParams.get("route"), "home");
});

test("restricted maps and removed guides do not leak via related funding paths", () => {
  const locked = createTsLoader({ "@/lib/content-access": { requiresLoginForContent: () => true } });
  assert.deepEqual(locked("lib/mcp/funding.ts").fundingFor("资金地图"), []);
  const empty = createTsLoader({ "./public-articles": { publicArticles: () => new Map() } });
  assert.deepEqual(empty("lib/mcp/funding.ts").fundingFor("汇丰转到海妖"), []);
});
