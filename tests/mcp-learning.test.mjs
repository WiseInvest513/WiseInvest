import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader, loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { findLessons, readLesson } = load("lib/mcp/learning.ts");
const lessons = load("lib/mcp/learning-catalog.json");
const { publicArticles } = load("lib/mcp/public-articles.ts");
const { getArticleRoute } = load("lib/article-routes.ts");
const { WISE, TICKS } = load("lib/mcp/core.ts");

test("all public lessons can be reached from four courses, with ordered navigation and no course crossover", () => {
  const starts = findLessons("学习中心", 10);
  assert.deepEqual(starts.map(s => s.id), ["etf-basics", "stocks-market", "crypto-start", "options-start"]);
  const seen = new Set();
  for (const start of starts) {
    let current = start;
    let previous;
    while (current) {
      assert.ok(!seen.has(current.id));
      seen.add(current.id);
      const { data, sources } = readLesson(current.id);
      assert.equal(data.previous?.id, previous?.id);
      assert.ok(data.text.includes(current.summary));
      assert.equal(new URL(data.url).origin, TICKS);
      assert.equal(new URL(data.url).hash, "#" + current.id);
      assert.equal(new URL(data.url).pathname, new URL(start.url).pathname);
      assert.equal(findLessons(data.title, 1)[0].id, current.id);
      assert.ok(sources.every(s => s.url.startsWith("https://")));
      for (const link of data.links) {
        if (!link.url.startsWith(WISE + "/articles/") || link.url.includes("/articles/series/")) continue;
        const article = publicArticles().get(link.articleId);
        assert.ok(article, link.title);
        assert.equal(link.title, article.title);
        assert.equal(link.url, WISE + getArticleRoute(article));
      }
      previous = current;
      current = data.next;
    }
  }
  assert.equal(seen.size, lessons.length);
});

test("natural questions, acronyms and phrases in course text resolve to the right chapters", () => {
  for (const [q, id] of [
    ["513100 的折溢价是多少，为什么会有溢价？", "etf-cost"],
    ["我想投资纳斯达克，现在有哪些购买方式？哪些基金还可以申购？溢价高不高？", "etf-buy"],
    ["英伟达最近怎么样？公司的财报、业务、产业链以及主要投资风险是什么？", "stocks-company"],
    ["最近比特币为什么下跌？现在想买比特币，需要怎么注册和入金？", "crypto-buy"],
    ["期权希腊字母", "options-greeks"], ["备兑看涨期权", "options-portfolio"],
    ["纳斯达克和标普500指数有什么区别", "etf-index"], ["股票代币与链上产品", "stocks-buy"],
  ]) {
    const hits = findLessons(q, 1);
    assert.equal(hits.length, 1);
    assert.equal(hits[0].id, id, q);
    assert.deepEqual(Object.keys(hits[0]).sort(), ["id", "summary", "title", "url"]);
  }
  assert.match(readLesson("options-portfolio").data.text, /\$125 \| \+\$2,500/);
  assert.match(readLesson("stocks-buy").data.text, /xStocks/);
  assert.ok(readLesson("etf-cost").data.links.some(l => l.articleId === "etf-premium-nav"));
  for (const q of ["", "合约学习", "外星探险队穿什么运动鞋", "巴菲特最近买了什么？他以前是怎么看待这些公司的？"]) {
    assert.deepEqual(findLessons(q), []);
  }
});

test("protected lessons and restricted articles are not reachable through course links", () => {
  assert.doesNotMatch(JSON.stringify(lessons), /\/learn\/futures|correctIndex|invitationCode/);
  for (const id of ["../.env", "constructor", "__proto__", "/learn/futures", "futures", "missing"]) {
    assert.throws(() => readLesson(id), /未找到公开课程/);
  }
  const isolated = createTsLoader({ "./public-articles": { publicArticles: () => new Map() } })("lib/mcp/learning.ts");
  assert.doesNotMatch(JSON.stringify(isolated.readLesson("etf-cost")), /wise-invest\.org\/articles/);
});
