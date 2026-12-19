import test from "node:test";
import assert from "node:assert/strict";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const earlier = minutes => new Date(Date.now() - minutes * 60000).toISOString();
const heading = { title: "NVIDIA reports earnings", titleZh: "英伟达发布财报", source: "IR", channel: "earnings", symbols: ["NVDA"], publishedAt: earlier(10), url: "https://investor.nvidia.com/news" };
const us = { fetchedAt: earlier(5), items: [heading, { ...heading, title: "AAPL reports earnings", titleZh: "苹果财报", symbols: ["AAPL"], url: "https://www.apple.com/newsroom/" }] };
const item = { id: "123", title: "比特币快讯", text: "比特币快讯\n公开资讯。", source: "EquationNews", channels: ["main"], published_at: earlier(2), coins: ["BTC"], url: "https://eqn.news/main/123", source_url: "https://example.org/release" };
const crypto = { status: "fresh", checked_at: earlier(0), fetched_at: earlier(1), data: { items: [item] } };

function setup(payload = crypto, stocks = us) {
  const requests = [];
  const load = createTsLoader({
    "./ticks": { async ticks(path) {
      requests.push(path);
      if (payload instanceof Error) throw payload;
      return payload;
    } },
    "./news-catalog.json": stocks,
  });
  return { requests, get: load("lib/mcp/news.ts").newsTool.run };
}

test("US filters use WiseTicks headlines, publisher, date precision and original links", async () => {
  const day = "2025-12-01";
  const { requests, get } = setup(null, { ...us, items: [
    ...us.items, { ...heading, datePrecision: "day", publishedAt: day, url: "https://investor.nvidia.com/previous" },
    { ...heading, titleZh: undefined, publishedAt: earlier(-10) },
  ]});
  const res = await get({ market: "us", symbol: " nvda " });
  assert.deepEqual(res.data.items.map(s => s.publishedAt), [heading.publishedAt, day]);
  assert.equal(res.data.items[1].datePrecision, "day");
  assert.equal(res.data.items[0].originalTitle, heading.title);
  assert.equal(res.asOf, us.fetchedAt);
  assert.ok(res.sources.some(s => s.url === heading.url));
  assert.ok(res.sources.some(s => s.url.endsWith("/stocks?view=news")));
  const filtered = await get({ market: "us", query: "苹果" });
  assert.deepEqual(filtered.data.items[0].symbols, ["AAPL"]);
  assert.deepEqual(requests, []);
});

test("Web3 uses the same channel, coin and encoded keyword as the public page", async () => {
  const { requests, get } = setup({ ...crypto, data: { items: [{ ...item, channels: ["binance"] }] } });
  const res = await get({ market: "crypto", symbol: "btc", query: "比特币", channel: "binance" });
  assert.deepEqual(requests, ["/api/crypto/news?channel=binance&limit=20&coin=BTC&query=" + encodeURIComponent("比特币")]);
  assert.equal(res.data.feeds[0].status, "fresh");
  assert.equal(res.data.feeds[0].latestPublishedAt, item.published_at);
  assert.equal(res.data.items[0].url, item.source_url);
  assert.equal(res.data.items[0].excerpt, "公开资讯。");
  assert.match(res.warnings.join(" "), /交易所原公告/);
  const page = new URL(res.sources[0].url);
  assert.equal(page.searchParams.get("channel"), "binance");
  assert.equal(page.searchParams.get("coin"), "BTC");
  assert.equal(page.searchParams.get("query"), "比特币");
});

test("a recent check does not turn old headlines, stale upstream data or old captures into fresh news", async () => {
  const old = earlier(48 * 60);
  for (const source of [
    { ...crypto, data: { items: [{ ...item, published_at: old }] } },
    { ...crypto, fetched_at: old }, { ...crypto, status: "stale" },
  ]) {
    const { get } = setup(source);
    const res = await get({ symbol: "BTC" });
    assert.equal(res.data.feeds.length, 1);
    assert.equal(res.data.feeds[0].status, "stale");
    assert.match(res.summary, /历史快照/);
    assert.match(res.warnings.join(" "), /无法单凭新闻判断/);
  }
  const { get } = setup(crypto, { fetchedAt: old, items: [{ ...heading, publishedAt: earlier(49 * 60) }] });
  assert.equal((await get({ market: "us" })).data.feeds[0].status, "stale");
});

test("a failed Web3 request leaves the other market available and distinct from an empty feed", async () => {
  const { get } = setup(new Error("private diagnostics"));
  const res = await get({ market: "all" });
  assert.equal(res.data.feeds[1].status, "unavailable");
  assert.equal(res.data.items.length, 2);
  assert.equal(res.asOf, null);
  assert.doesNotMatch(JSON.stringify(res), /private diagnostics/);
  const empty = setup({ ...crypto, data: { items: [] } });
  assert.equal((await empty.get({ market: "crypto" })).data.feeds[0].matched, 0);
  assert.equal((await empty.get({ market: "crypto" })).data.feeds[0].status, "fresh");
});

test("combined feed retains both markets without allowing invalid, duplicate or future stories", async () => {
  const { get } = setup({ ...crypto, data: { items: [
    { ...item, source_url: "javascript:alert(1)", dump: "UNWANTED" },
    { ...item, source_url: null }, { ...item, published_at: earlier(-10) },
    { ...item, source_url: "https://user:pw@x.com", url: "file:///raw" },
    { ...item, title: "Another story", source_url: "https://example.org/more", published_at: earlier(4) },
  ] } });
  const res = await get({ market: "all", limit: 2 });
  assert.deepEqual(res.data.items.map(item => item.market), ["crypto", "us"]);
  assert.equal(res.data.items[0].url, item.url);
  assert.equal(res.data.feeds[1].matched, 2);
  assert.doesNotMatch(JSON.stringify(res), /UNWANTED|user:pw|javascript:|file:/);
});

test("invalid feeds, parameters, arbitrary paths and wrong symbol contexts are rejected before fetch", async () => {
  const { requests, get } = setup();
  for (const args of [
    { market: "europe" }, { channel: "other" }, { channel: "main", market: "us" },
    { symbol: "AAPL", market: "crypto" }, { symbol: "BTC&query=bad" }, { query: "BTC#fake" },
    { query: "https://private.example" }, { query: "a".repeat(33) }, { path: "/api/news" }, { limit: 21 },
  ]) await assert.rejects(get(args));
  assert.deepEqual(requests, []);
});
