import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { summarizeAccountInterests, buildInterestRecommendations } = load("lib/account-interest-recommendations.ts");
const now = new Date("2026-12-11T12:00:00Z");
const at = "2026-12-10T09:00:00Z";
const old = "2026-10-01T00:00:00Z";
const future = "2026-12-12T00:00:00Z";
const article = (id, domainId) => ({ id, title: id, domainId, href: `/articles/${domainId}/${id}` });
const articles = [article("etf-a", "etf"), article("etf-b", "etf"), article("etf-c", "etf"), article("stock-a", "us-stocks"), article("stock-b", "us-stocks"), article("stock-c", "us-stocks")];
const categories = [{ id: "etf", title: "ETF 投资", href: "/articles/categories/etf", description: "ETF", topics: [{ id: "funds", href: "/articles/categories/etf/funds", entryArticleIds: ["etf-a"] }] }, { id: "us-stocks", title: "美股投资", href: "/articles/categories/us-stocks", description: "美股", topics: [{ id: "stock", entryArticleIds: ["stock-a"] }] }];
const series = [{ id: "etf", href: "/articles/series/etf", chapters: articles.filter(item => item.domainId === "etf") }, { id: "mixed", href: "/articles/series/mixed", chapters: [articles[0], articles[3]] }];
const read = (articleId, completedAt = at, lastReadAt = completedAt ?? at) => ({ articleId, completedAt, lastReadAt });
const favorite = (id, href, contentType = "ARTICLE", favoritedAt = at) => ({ id, href, contentType, favoritedAt, title: id, summary: null, category: "", lastViewedAt: null });
const summarize = (records, favorites = []) => summarizeAccountInterests({ records, favorites, articles, categories, series, now });

test("ETF and US stock preferences use distinct completed articles, with stronger weight than saves", () => {
  const etf = summarize([read("etf-a"), read("etf-b"), read("etf-c")], [favorite("s", articles[3].href)]);
  assert.equal(etf.state, "focused"); assert.equal(etf.primaryDomainId, "etf");
  assert.equal(etf.readCount, 3); assert.equal(etf.favoriteCount, 1);
  assert.deepEqual(etf.domains.map(item => [item.id, item.score]), [["etf", 9], ["us-stocks", 1]]);
  const stocks = summarize([read("stock-a"), read("stock-b"), read("stock-c")], [favorite("e", articles[0].href)]);
  assert.equal(stocks.primaryDomainId, "us-stocks"); assert.equal(stocks.state, "focused");
});

test("cold start, sparse evidence, ties and near-ties do not infer a single preference", () => {
  assert.equal(summarize([]).state, "empty");
  assert.equal(summarize([read("etf-a")]).state, "small");
  assert.equal(summarize([read("etf-a"), read("etf-b")]).primaryDomainId, null);
  const tied = summarize([read("etf-a"), read("etf-b"), read("stock-a"), read("stock-b")]);
  assert.equal(tied.state, "mixed"); assert.equal(tied.primaryDomainId, null);
  const near = summarize([read("etf-a"), read("stock-a")], [favorite("e", articles[1].href)]);
  assert.equal(near.state, "mixed");
  assert.match(near.explanation, /分散或接近/);
});

test("a recent read wins over a save of the same article, including URL query/hash variants", () => {
  const result = summarize([read("etf-a"), read("etf-a", at, "2026-12-11T01:00:00Z")], [
    favorite("save1", articles[0].href), favorite("save2", `${articles[0].href}?series=etf#h-3`),
    favorite("save3", `${articles[1].href}#h-2`),
  ]);
  assert.equal(result.readCount, 1); assert.equal(result.favoriteCount, 1);
  assert.equal(result.signalCount, 2); assert.equal(result.deduplicatedFavorites, 1);
  assert.deepEqual(result.distribution, { article: 2, series: 0, category: 0 });
  assert.equal(result.domains[0].score, 4);
});

test("series and category saves count once each and never become completed chapters", () => {
  const result = summarize([], [favorite("series", series[0].href, "ARTICLE"), favorite("category", categories[0].href, "ARTICLE_CATEGORY")]);
  assert.equal(result.readCount, 0); assert.equal(result.favoriteCount, 2); assert.equal(result.domains[0].score, 2);
  assert.equal(result.state, "small");
  assert.deepEqual(result.distribution, { article: 0, series: 1, category: 1 });
  const mixedSeries = summarize([], [favorite("mixed", series[1].href, "ARTICLE_SERIES")]);
  assert.equal(mixedSeries.favoriteCount, 1); assert.equal(mixedSeries.domains[0].id, "mixed-series");
});

test("30-day window is based on completion/save time, with future, invalid and missing metadata excluded", () => {
  const result = summarize([read("etf-a", old, at), read("etf-b", future), read("stock-a", "invalid", at), read("missing")], [
    favorite("old", articles[0].href, "ARTICLE", old), favorite("future", articles[1].href, "ARTICLE", future),
    favorite("missing", "/articles/etf/deleted"), favorite("foreign", "https://elsewhere.test/articles/etf/etf-a"),
  ]);
  assert.equal(result.signalCount, 0); assert.equal(result.state, "empty");
  assert.equal(result.distribution.article, 4); // Distribution is all-time; interest is recent only.
  assert.equal(result.unclassifiedFavorites, 2);
  assert.equal(summarize([read("etf-a", "2026-11-11T12:00:00Z")]).readCount, 1);
  assert.equal(summarize([read("etf-a", "2026-11-11T11:59:59Z")]).readCount, 0);
});

test("latest unread state removes completion; views alone are not read evidence", () => {
  const result = summarize([read("etf-a"), read("etf-a", null, "2026-12-11T01:00:00Z"), read("etf-b", null)]);
  assert.equal(result.readCount, 0); assert.equal(result.state, "empty");
});

test("neutral recommendations span real themes and unrelated saved record types do not inflate the distribution", () => {
  const summary = summarize([], [favorite("route", "/roadmap", "ROADMAP_ROUTE")]);
  assert.deepEqual(summary.distribution, { article: 0, series: 0, category: 0 });
  assert.equal(summary.signalCount, 0);
  const result = buildInterestRecommendations(summary, { articles, categories, series });
  assert.deepEqual(result.general.map(item => item.id), ["etf-a", "stock-a"]);
});

test("recommendation IDs resolve to published Galaxy, broker comparison and IBKR articles and frozen URLs", () => {
  const registry = JSON.parse(fs.readFileSync(new URL("../lib/article-url-registry.json", import.meta.url), "utf8"));
  const root = new URL("../content/articles/", import.meta.url);
  const files = fs.readdirSync(root, { recursive: true }).filter(file => /\.md$/.test(file));
  const metadata = files.map(file => fs.readFileSync(new URL(file, root), "utf8").split("---")[1] ?? "");
  const ids = ["galaxy-etf-guide", "etf-how-it-works", "qqq-buying-walkthrough", "bbae-schwab-ibkr-comparison", "IBKR", "us-stock-first-order", "us-stock-start"];
  const published = ids.map(id => {
    assert.ok(metadata.some(front => new RegExp(`^id: ${id}$`, "m").test(front)), `${id} must have a real published article`);
    const route = registry[id]; assert.ok(route);
    return { id, title: id, href: `/articles/${route.routeCategory}/${route.slug}` };
  });
  const result = buildInterestRecommendations(summarize([]), { articles: published, categories, series });
  assert.equal(result.etf.account[0].href, "/articles/etf/galaxy-etf-commission");
  assert.equal(result.usStocks.compare[0].href, "/articles/cross-border/bbae-schwab-ibkr-comparison");
  assert.equal(result.usStocks.conditional[0].href, "/articles/cross-border/ibkr-account");
  const unavailable = buildInterestRecommendations(summarize([]), { articles: [], categories, series });
  assert.deepEqual(unavailable.etf.account, []); assert.deepEqual(unavailable.usStocks.conditional, []);
});

test("crypto focus uses the same 30-day evidence rules as other themes", () => {
  const crypto = [article("coin-a", "crypto"), article("coin-b", "crypto"), article("coin-c", "crypto")];
  const cryptoCategory = {
    id: "crypto", title: "加密资产", href: "/articles/categories/crypto",
    topics: [{ id: "buying", entryArticleIds: ["coin-a"] }],
  };
  const analyze = records => summarizeAccountInterests({
    articles: [...articles, ...crypto], categories: [...categories, cryptoCategory],
    series, records, favorites: [], now,
  });

  const focused = analyze([read("coin-a"), read("coin-b"), read("coin-c"), read("etf-a")]);
  assert.equal(focused.state, "focused");
  assert.equal(focused.primaryDomainId, "crypto");
  assert.match(focused.explanation, /加密资产/);

  const sparse = analyze([read("coin-a"), read("coin-b")]);
  assert.equal(sparse.state, "small");
  assert.equal(sparse.primaryDomainId, null);

  const mixed = analyze([read("coin-a"), read("coin-b"), read("stock-a"), read("stock-b")]);
  assert.equal(mixed.state, "mixed");
  assert.equal(mixed.primaryDomainId, null);
});

test("crypto tutorials and product hubs resolve through the live article index and product catalog", () => {
  const { getAllArticles, getArticleRoute } = load("lib/articles.ts");
  const { getPlatform, getPlatformHref } = load("lib/platforms.ts");
  const published = getAllArticles().map(article => ({
    id: article.id, title: article.title, href: getArticleRoute(article),
  }));
  const build = articles => buildInterestRecommendations(summarize([]), { articles, categories, series }).crypto;
  const crypto = build(published);

  assert.deepEqual(crypto.learn.map(item => item.href), [
    "/articles/crypto/exchange-account-security",
    "/articles/crypto/transfer-networks",
    "/articles/crypto/buy-bitcoin",
  ]);
  assert.deepEqual(crypto.compare.map(item => item.href), ["/articles/crypto/choose-an-exchange"]);
  assert.deepEqual(crypto.products.map(item => item.id), ["binance", "okx", "bitget"]);
  for (const item of crypto.products) {
    const platform = getPlatform(item.id);
    assert.equal(platform?.categoryId, "exchanges");
    assert.equal(item.title, platform.name);
    assert.equal(item.href, getPlatformHref(platform.slug));
    assert.equal(item.kind, "platform");
    assert.ok(published.some(article => article.id === platform.mainArticleId));
    const withoutMainArticle = build(published.filter(article => article.id !== platform.mainArticleId));
    assert.ok(withoutMainArticle.products.every(product => product.id !== item.id));
  }
  assert.deepEqual(build([]), { learn: [], compare: [], products: [] });
});
