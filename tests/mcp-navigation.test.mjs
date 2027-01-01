import test from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { search } = load("lib/mcp/research.ts");
const { publicArticles } = load("lib/mcp/public-articles.ts");
const { tools } = load("lib/mcp/registry.ts");
const route = load("app/api/mcp/route.ts");
const run = args => search.run(args);

// Replay the original queries through the public input shape. No test prompts
// are shipped in tool descriptions, subject labels or the article index.
const queries = [
  "我是小白如何投资美股？",
  "我是一个小白，我如何从 0~1 的投资美股？",
  "第一次接触美股，应该从哪儿开始？",
  "我完全没买过美股，第一步该干嘛？",
  "我是一个小白，如何从零开始投资美股？",
  "美股入门，怎么从零开始学习美股投资？",
  "我想把一笔钱从国内转到这个券商里面的话，如何去做？",
  "我想把钱从国内银行卡转到境外券商，怎么操作？",
  "我人在内地，钱在国内，怎么往美股账户里打钱？",
  "内地银行卡里的人民币能直接转到美股券商吗？",
  "我想从国内给境外券商入金，如何做？",
  "给境外券商入金前，怎么确认资金用途、账户和币种是否符合要求？"
];

test("12 natural questions lead to public course and article evidence", async () => {
  for (const [i, query] of queries.entries()) {
    const { data, sources, summary } = await run({ query });
    const guide = data.guides[0];
    const chapter = (await run(guide.readSection)).data;
    assert.equal(chapter.passages[0].url, guide.url, query);
    assert.ok(chapter.passages[0].text.length > 40);
    assert.ok((await run(data.browse[0])).data.items.length);
    if (i < 6) {
      assert.equal(sources[0].url, "https://www.wise-etf.com/learn/stocks#stocks-market", query);
      assert.equal(guide.articleId, "us-stock-start");
      assert.ok(data.guides.some(g => g.articleId === "domestic-hk-us-guide"));
      const lesson = (await run(data.lessons[0].read)).data;
      assert.equal(lesson.url, sources[0].url);
      assert.ok(summary.includes(data.lessons[0].summary));
      assert.ok(lesson.text.includes(data.lessons[0].summary));
    } else {
      assert.equal(sources[0].url, "https://www.wise-invest.org/articles/cross-border/broker-deposit-details#h-0", query);
      assert.equal(sources[0].url, guide.url);
      assert.match(data.clarify, /用途/);
      if (/内地|国内/.test(query)) {
        const context = data.guides.find(g => g.excerpt?.text.includes("购汇"));
        assert.ok(context, query);
        assert.match((await run(context.readSection)).data.passages[0].text, /境外证券/);
        assert.equal(data.funding.length, 0);
      }
      assert.doesNotMatch(summary + data.followUps.join(" "), /StarryBlu|充值奖励/);
    }
    const titles = [...data.lessons, ...data.guides].map(r => r.title);
    for (const title of data.followUps) assert.ok(titles.includes(title), title);
    const follow = (await run({ query: data.followUps[0], limit: 1 })).data;
    assert.equal(follow.results[0].title, data.followUps[0]);
  }
});

test("different subjects share entry ranking and retain specific tasks", async () => {
  for (const [query, first] of [
    ["头一回碰美国股票，有没有给新手看的？", "stocks-market"],
    ["我想玩加密，怎么开始？", "crypto-start"],
    ["没接触过加密货币，从哪儿学起？", "crypto-start"],
    ["想入门期权，先学什么？", "options-start"],
    ["第一次接触ETF，从哪里开始学？", "etf-basics"],
  ]) {
    const result = await run({ query, limit: 1 });
    assert.equal(result.data.results.length, 1);
    assert.equal(result.data.lessons[0].id, first, query);
    assert.equal(result.sources[0].url, result.data.lessons[0].url);
  }
  const both = (await run({ query: "我是小白，我想学美股和加密资产，分别从哪里入门？" })).data;
  assert.deepEqual(both.lessons.slice(0, 2).map(l => l.id), ["stocks-market", "crypto-start"]);
  assert.deepEqual(both.browse.map(b => b.collection), ["course:stocks", "course:crypto"]);
  const trading = await run({ query: "我是美股新手，第一次下单怎么知道成交了？" });
  assert.match(trading.sources[0].title, /下单/);
  assert.equal(trading.data.lessons[0].id, "stocks-trading");
  const details = await run({ query: "转到券商的收款人名字和我本人不同，同名入金怎么核对？" });
  assert.match(details.sources[0].title, /同名/);
  const reverse = await run({ query: "从我的美股账户转钱到银行卡，怎么做？" });
  assert.ok(reverse.data.funding.some(r => r.url.includes("direction=back")));
  assert.doesNotMatch(reverse.sources[0].title, /先看券商接受什么/);
});

test("an unspecified topic or missing evidence does not manufacture citations", async () => {
  for (const query of ["我是小白，怎么开始？", "外星探险队穿什么运动鞋"]) {
    const { data, sources } = await run({ query });
    assert.equal(data.noMatch, true, query);
    assert.deepEqual(data.followUps, []);
    assert.deepEqual(sources, []);
    assert.ok((await run(data.browse[0])).data.collections.length);
  }
  assert.match((await run({ query: "我是小白，怎么开始？" })).data.clarify, /主题/);
});

test("directory only exposes published metadata with repeatable paginated reads", async () => {
  const { collections, tools: others } = (await run({ kind: "directory" })).data;
  assert.deepEqual(others.map(t => t.name).sort(), tools.filter(t => t.name !== "search_wise").map(t => t.name).sort());
  assert.equal(new Set(collections.map(c => c.browse.collection)).size, collections.length);
  const firstPage = (await run({ kind: "directory", limit: 3 })).data;
  const secondPage = (await run(firstPage.nextPage)).data;
  assert.deepEqual(secondPage.collections, collections.slice(3, 6));
  assert.equal(secondPage.revision, firstPage.revision);
  await assert.rejects(run({ ...firstPage.nextPage, revision: "0".repeat(32) }), /更新/);
  const queue = new Map(collections.map(c => [c.browse.collection, c.browse]));
  const ids = new Set();
  for (const [key, browse] of queue) {
    const seen = new Set();
    let args = { ...browse, limit: 7 };
    do {
      const { data } = await run(args);
      for (const row of data.items) {
        assert.ok(!("text" in row || "passages" in row));
        if (row.read.articleId) assert.ok(row.date);
        const id = row.read.articleId || row.read.lessonId;
        assert.ok(!seen.has(id), key + "/" + id);
        seen.add(id);
        if (row.read.articleId) assert.ok(publicArticles().has(id), id);
        if (!ids.has(id)) {
          const source = await run(row.read);
          assert.equal(source.data.url, row.url);
          assert.equal(row.date, source.asOf);
          ids.add(id);
        }
        for (const tag of row.tags ?? []) queue.set(tag.browse.collection, tag.browse);
      }
      args = data.nextPage;
      if (args) assert.equal(args.revision, data.revision);
      else assert.equal(seen.size, data.total);
    } while (args);
  }
  assert.ok(queue.has("tag:topic-brokers"));
  const filtered = (await run({ kind: "directory", query: "美国股票" })).data;
  assert.ok(filtered.collections.some(c => c.browse.collection === "course:stocks"));
  const more = (await run({ kind: "directory", collection: "course:stocks", limit: 1 })).data.nextPage;
  await assert.rejects(run({ ...more, revision: "0".repeat(32) }), /更新/);
  for (const args of [{ ...more, page: 1000 }, { ...more, query: "test" }, { ...more, lessonId: "stocks-market" },
    { kind: "directory", collection: "series:unpublished" }, { collection: "course:stocks", query: "美股" }]) {
    await assert.rejects(run(args));
  }
});

test("SDK can discover, page, switch sites, follow related articles and read a section via the MCP handler", async () => {
  const endpoint = new URL("http://127.0.0.1:3002/api/mcp");
  const transport = new StreamableHTTPClientTransport(endpoint, {
    fetch: async (url, init) => {
      const req = new Request(url, init);
      assert.equal(req.url, endpoint.href);
      req.headers.set("host", endpoint.host);
      return route[req.method](req);
    },
  });
  const client = new Client({ name: "wise-reading-test", version: "1.0" });
  const call = async args => {
    const result = await client.callTool({ name: "search_wise", arguments: args });
    assert.ok(!result.isError, result.content[0]?.text?.slice(0, 200));
    assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
    return result.structuredContent.data;
  };
  try {
    await client.connect(transport);
    const list = (await client.listTools()).tools;
    assert.match(client.getInstructions(), /kind=directory/);
    assert.match(list.find(t => t.name === "search_wise").description, /kind=directory/);
    const menu = await call({ kind: "directory" });
    const stock = menu.collections.find(c => c.browse.collection === "course:stocks");
    const first = await call({ ...stock.browse, limit: 2 });
    const lesson = await call(first.items[0].read);
    const next = await call(lesson.next.read);
    assert.equal(next.url, first.items[1].url);
    assert.deepEqual(next.previous.read, first.items[0].read);
    const more = await call(first.nextPage);
    const accounts = await call(more.items.find(r => r.read.lessonId === "stocks-start").read);
    const link = accounts.links.find(l => l.read);
    const guide = await call(link.read);
    assert.equal(guide.url, link.url);
    for (const item of [guide.related[0], guide.references.find(r => r.articleId)]) {
      assert.equal((await call(item.read)).articleId, item.articleId);
    }
    const series = await call(menu.collections.find(c => c.browse.collection === "series:crypto-basics").browse);
    const intro = await call(series.items[0].read);
    assert.equal((await call(intro.series.next.read)).articleId, series.items[1].read.articleId);
    const hit = (await call({ query: queries[6] })).guides[0];
    assert.equal((await call(hit.readSection)).passages[0].url, hit.url);
  } finally {
    await client.close();
  }
});
