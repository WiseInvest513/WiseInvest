// node scripts/mcp-unified-smoke.mjs [http://127.0.0.1:3002/api/mcp]
// Exercise the public SDK interface only. A dated snapshot can verify retrieval,
// but a missing feed, empty table or unavailable source cannot pass this check.
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const endpoint = new URL(process.argv[2] ?? "http://127.0.0.1:3002/api/mcp");
assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname) &&
  ["http:", "https:"].includes(endpoint.protocol) && !endpoint.username && !endpoint.password, "仅允许本机 MCP 地址");
const client = new Client({ name: "wise-unified-check", version: "1.0.0" });
const wise = "https://www.wise-invest.org";
const ticks = "https://www.wise-etf.com";
const readOnly = new Set();
const search = args => call({ name: "search_wise", arguments: args });
const dated = value => typeof value === "string" && Number.isFinite(Date.parse(value));
const positive = value => Number.isFinite(value) && value > 0;

async function call(request) {
  assert.ok(readOnly.has(request.name), "未登记的只读工具 " + request.name);
  const reply = await client.callTool(request);
  const text = reply.content[0]?.text;
  assert.ok(!reply.isError, request.name + " " + text?.slice(0, 180));
  const result = reply.structuredContent;
  assert.deepEqual(JSON.parse(text), result);
  assert.ok(result.summary?.trim() && result.data, request.name + " 无结果");
  assert.ok(result.sources?.length && result.sources.every(s => new URL(s.url).protocol === "https:"));
  return result;
}

// Replay the exact request, including filters and limits, even when the full
// result fits inline. Validate both snapshots independently as feeds may move.
async function replay(root, name, filters, validate) {
  const label = name + " " + JSON.stringify(filters);
  const entry = root.data.evidence.find(({ request }) => request.name === name &&
    Object.entries(filters).every(([key, value]) => request.arguments[key] === value));
  assert.ok(entry, "未联查 " + label);
  assert.equal(entry.unavailable, false, label + " 首次查询不可用 " + entry.summary);
  const origin = name === "search_wealth_library" ? wise : ticks;
  assert.ok(entry.sources.some(s => new URL(s.url).origin === origin && root.sources.some(r => r.url === s.url)), label);
  if (!entry.summaryOnly) validate(entry.data);
  const result = await call(entry.request);
  assert.ok(result.sources.some(s => new URL(s.url).origin === origin), label);
  validate(result.data);
  console.log("  复查", label, result.summary.split("\n")[0].slice(0, 96));
  return result.data;
}

async function readPages(item, library = false) {
  const id = library ? "documentId" : "articleId";
  const name = library ? "search_wealth_library" : "search_wise";
  assert.ok(item?.read?.[id], name + " 缺少续读参数");
  if (!library) assert.equal(item.articleId, item.read.articleId);
  let args = item.read;
  let pages, page = 0, body = "";
  while (args) {
    const { data } = await call({ name, arguments: args });
    assert.equal(data[id], item.read[id]);
    assert.equal(new URL(data.url).origin, wise);
    assert.equal(data.page, ++page);
    pages ??= data.pageCount;
    assert.ok(Number.isInteger(pages) && pages >= page && pages === data.pageCount);
    assert.equal(Boolean(data.nextPage), page < pages);
    if (library) {
      assert.equal(data.author, item.author);
      assert.equal(data.year, item.read.year);
      assert.ok(data.text?.trim());
      body += data.text;
    } else {
      assert.equal(data.scope, "article");
      body += (data.introduction ?? "") + data.passages.map(p => p.text).join("");
    }
    args = data.nextPage;
  }
  assert.ok(body.trim(), item.title + " 缺少正文");
  if (library && item.excerpt) assert.ok(body.includes(item.excerpt), "文集正文与检索摘录不符");
  console.log("  读完", item.read[id], page, "页");
}

async function readLesson(item) {
  assert.ok(item?.read?.lessonId, "缺少课程续读参数");
  const { data } = await search(item.read);
  assert.equal(data.id, item.id);
  assert.equal(data.url, item.url);
  assert.equal(new URL(data.url).origin, ticks);
  assert.ok(data.text?.includes(item.summary) && data.text.length > item.summary.length);
  return data;
}

async function ask(query, articleId, lessonId) {
  const root = await search({ query });
  const guide = root.data.guides.find(g => g.articleId === articleId);
  assert.ok(guide && root.sources.some(s => new URL(s.url).origin === wise), "缺少研究或教程 " + articleId);
  await readPages(guide);
  if (lessonId) {
    const chapter = await readLesson(root.data.lessons.find(l => l.id === lessonId));
    if (lessonId === "etf-cost") assert.ok(chapter.links.some(l => l.articleId === articleId));
    console.log("  课程", chapter.id, chapter.title);
  }
  return root;
}

function news(root, filters) {
  return replay(root, "get_market_news", filters, data => {
    const feed = data.feeds.find(f => f.market === filters.market);
    assert.ok(feed?.matched > 0 && ["fresh", "stale"].includes(feed.status), "快讯不可用或无匹配记录");
    assert.ok(data.items?.length && data.items.every(item => item.market === filters.market &&
      dated(item.publishedAt) && item.title && item.url.startsWith("https://") &&
      (!filters.channel || item.channel === filters.channel)), "快讯缺少日期、原文或频道不符");
    const symbol = filters.symbol ?? filters.query;
    assert.ok(data.items.some(item => item.symbols.includes(symbol) ||
      (symbol === "BTC" && /BTC|比特币/i.test(item.title + item.excerpt))), "快讯与请求标的不匹配");
  });
}

function premium(row) {
  assert.ok(dated(row.asOf) && positive(row.marketPriceCny) && positive(row.navCny) && Number.isFinite(row.premiumPct));
  assert.ok(Math.abs((row.marketPriceCny / row.navCny - 1) * 100 - row.premiumPct) < 0.01, "折溢价复算不符");
}

function board(root, view, filters) {
  return replay(root, "get_etf_data", { view, ...filters }, data => {
    assert.equal(data.view, view);
    assert.ok(data.rows?.length && data.matched >= data.rows.length, "看板无匹配记录");
    assert.equal(data.fresh, data.rows.filter(r => r.freshness === "fresh").length);
    for (const row of data.rows) {
      if (filters.code) assert.equal(row.code, filters.code);
      else assert.match(row.name + row.trackingIndex, /(?:纳指|纳斯达克|NASDAQ)\s*100/i);
      assert.ok(dated(row.asOf) && ["fresh", "stale"].includes(row.freshness), row.code + " 日期错位或不可用");
      if (row.freshness === "fresh") assert.equal(row.asOf, data.expectedDate);
      if (view === "premium") {
        premium(row);
        assert.ok(dated(row.navAsOf) && dated(row.quoteAsOf));
        assert.equal(row.crossDate, row.asOf !== row.navAsOf.slice(0, 10));
      } else {
        assert.equal(row.channel, "agency");
        assert.ok(["open", "limited", "suspended"].includes(row.status));
        if (row.status === "limited") assert.ok(positive(row.dailyLimitCny), row.code + " 缺少限额");
      }
    }
  });
}

async function company(query) {
  const root = await ask(query, "nvidia-business-earnings", "stocks-company");
  await replay(root, "get_company", { symbol: "NVDA" }, data => {
    assert.equal(data.symbol, "NVDA");
    assert.ok(data.products?.length && data.riskWatch?.length && data.role);
    assert.ok(positive(data.quote?.priceUsd) && dated(data.quote.asOf), "缺少 NVDA 报价");
    const latest = data.earnings?.reports?.[0];
    assert.ok(dated(latest?.released) && Number.isFinite(latest.eps), "缺少已披露 EPS");
  });
  await replay(root, "get_industry_chain", { industry: "ai_chip", symbol: "NVDA" }, data => {
    assert.equal(data.focus?.symbol, "NVDA");
    assert.ok(data.stages.some(s => s.companies.some(c => c.symbol === "NVDA")));
  });
  await replay(root, "compare_holdings", { mode: "company", symbol: "NVDA" }, data => {
    assert.equal(data.symbol, "NVDA");
    assert.ok(dated(data.reportDate) && data.holders?.some(h => h.institution && positive(h.shares)));
  });
  await news(root, { market: "us", symbol: "NVDA" });
}

async function funds(query) {
  const root = await ask(query, "nasdaq-investment-guide", "etf-buy");
  for (const view of ["premium", "quota"]) {
    const data = await board(root, view, { keyword: "纳斯达克100" });
    console.log("  看板", view, data.rows[0].asOf, "符合更新日期", data.fresh, "/", data.rows.length,
      data.fresh ? "" : "仅有历史记录");
  }
}

async function bitcoin(query) {
  const root = await ask(query, "how-to-buy-bitcoin", "crypto-buy");
  assert.ok(root.data.funding.some(f => f.id === "exchange" && f.legs?.length), "缺少交易所资金路线");
  for (const id of ["biance-guide", "okx-guide", "crypto-c2c-funding"]) {
    const guide = root.data.guides.find(g => g.articleId === id);
    assert.ok(guide, "缺少注册或入金教程 " + id);
    await readPages(guide);
  }
  await replay(root, "get_crypto_market", { symbol: "BTC" }, data => {
    assert.equal(data.symbol, "BTC");
    assert.ok(positive(data.spot?.priceUsd) && dated(data.spot.asOf) && Number.isFinite(data.spot.change24hPct), "缺少 BTC 现货行情");
    assert.ok(Number.isFinite(data.liquidation24h?.totalUsd) && dated(data.liquidation24h.asOf), "缺少清算数据");
    assert.ok(data.derivatives.some(d => Number.isFinite(d.openInterest?.value) && Number.isFinite(d.funding?.ratePct)), "缺少合约数据");
  });
  await news(root, { market: "crypto", symbol: "BTC" });
  await news(root, { market: "crypto", channel: "oi", query: "BTC" });
}

async function holdings(query) {
  const root = await ask(query, "buffett-florida-1998-speech");
  await replay(root, "compare_holdings", { mode: "changes" }, data => {
    assert.equal(data.id, "buffett");
    assert.ok(dated(data.previousReportDate) && dated(data.reportDate) && data.previousReportDate < data.reportDate);
    assert.ok(data.changes?.some(c => c.name && ["new", "increase"].includes(c.state)), "未取回新增或增持明细");
  });
  const archive = root.data.evidence.find(e => e.request.name === "search_wealth_library" && e.request.arguments.query);
  assert.ok(archive, "缺少本季公司的历史文集匹配，不能只凭作者目录验收");
  const data = await replay(root, "search_wealth_library", { author: "buffett", query: archive.request.arguments.query }, d => {
    assert.ok(d.results?.some(r => r.author.includes("巴菲特") && r.read?.documentId && r.excerpt), "文集未命中正文");
  });
  await readPages(data.results.find(r => r.excerpt), true);
}

async function singleFund(query) {
  const root = await ask(query, "etf-premium-nav", "etf-cost");
  const { rows: [row] } = await board(root, "premium", { code: "513100" });
  console.log("  收盘日", row.asOf, "净值日", row.navAsOf, row.freshness);
  await replay(root, "get_etf_data", { code: "513100", view: "premium_history" }, data => {
    assert.equal(data.code, "513100");
    assert.match(data.basis, /同日/);
    assert.ok(data.points?.length, "无同日历史记录");
    data.points.forEach(premium);
  });
}

async function courses(query) {
  const { data } = await search({ query, kind: "lesson" });
  const paths = new Set();
  const seen = new Set();
  for (const start of data.lessons) {
    const path = new URL(start.url).pathname;
    paths.add(path);
    let chapter = await readLesson(start);
    while (chapter) {
      assert.ok(!seen.has(chapter.id), "课程导航重复");
      seen.add(chapter.id);
      if (!chapter.next) break;
      const previous = chapter.id;
      chapter = await readLesson({ ...chapter.next, read: { lessonId: chapter.next.id } });
      assert.equal(chapter.previous?.id, previous);
      assert.equal(new URL(chapter.url).pathname, path);
    }
  }
  assert.deepEqual(paths, new Set(["/learn/etf", "/learn/stocks", "/learn/crypto", "/learn/options"]));
  console.log("  读完", paths.size, "门公开课", seen.size, "章");
}

async function indices(query) {
  const root = await search({ query });
  for (const symbol of ["NDX", "SPX", "DJI"]) {
    await replay(root, "get_index_history", { symbol }, data => {
      assert.equal(data.symbol, symbol);
      assert.equal(data.basis, "daily_close_price_index");
      assert.equal(data.currency, "USD");
      assert.ok(positive(data.observations) && dated(data.start) && dated(data.asOf) && data.start < data.asOf);
      assert.ok(Number.isFinite(data.cagrPct) && Number.isFinite(data.cumulativePct));
      assert.ok(data.maxDrawdown?.drawdownPct < 0 && dated(data.longestRecovery?.recovery));
      if (data.ongoing) assert.equal(data.ongoing.recovery, null);
    });
  }
}

const cases = [
  [company, "英伟达最近怎么样？公司的财报、业务、产业链以及主要投资风险是什么？"],
  [funds, "我想投资纳斯达克，现在有哪些购买方式？哪些基金还可以申购？溢价高不高？"],
  [bitcoin, "最近比特币为什么下跌？现在想买比特币，需要怎么注册和入金？"],
  [holdings, "巴菲特最近买了什么？他以前是怎么看待这些公司的？"],
  [singleFund, "513100 的折溢价是多少，为什么会有溢价？"],
  [courses, "学习中心"],
  [indices, "纳斯达克100、标普500和道琼斯指数历史最大回撤、年化和回本时间分别是多少？"],
];

try {
  await client.connect(new StreamableHTTPClientTransport(endpoint, { requestInit: { redirect: "error" } }));
  for (const tool of (await client.listTools()).tools) {
    if (tool.annotations?.readOnlyHint && tool.annotations.destructiveHint === false) readOnly.add(tool.name);
  }
  let failed = 0;
  for (const [i, [check, prompt]] of cases.entries()) {
    console.log(i + 1, prompt);
    try {
      await check(prompt);
    } catch (error) {
      failed++;
      console.error("  未通过", check.name, error.message);
    }
  }
  console.log("联查和续读验证", cases.length - failed, "/", cases.length, "组。历史快照仅验证可读取，不确认实时状态。");
  if (failed) process.exitCode = 1;
} finally {
  await client.close();
}
