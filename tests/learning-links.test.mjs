import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader, loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { getAllArticles, getArticleRoute, toArticleListItem, getArticleFaqs } = load("lib/articles.ts");
const { directory, questionPageSize, searchQuestions } = load("lib/question-directory.ts");
const { questionTopics } = load("lib/question-topics.ts");
const { articleQuestions, searchLearningLinks } = load("lib/learning-links.ts");
const { filterArticleLibrary } = load("lib/article-library-filters.ts");
const articles = getAllArticles();
const hrefs = (links, kind) => links.filter(link => link.kind === kind).map(link => link.href);

test("each directory question has a readable canonical article with a route back to its own answer", () => {
  const paths = new Map(articles.map(item => [item.id, getArticleRoute(item)]));
  assert.ok(directory.items.length > 0);
  for (const item of directory.items) {
    assert.equal(item.href, paths.get(item.id), item.id);
    const links = articleQuestions(item.id);
    assert.equal(links.length, new Set(links.map(link => link.href)).size);
    assert.ok(links.some(({ href }) => {
      const { pathname, searchParams, hash } = new URL(href, "https://local.test");
      if (pathname !== "/questions") {
        return questionTopics.some(topic => pathname === "/questions/" + topic.slug && topic.guideId === item.id);
      }
      const term = directory.terms.get(searchParams.get("term"));
      const offset = (Number(searchParams.get("page") ?? 1) - 1) * questionPageSize;
      return term?.items.slice(offset, offset + questionPageSize).includes(item)
        && decodeURIComponent(hash) === "#question-" + item.id;
    }), item.id);
  }
  assert.deepEqual(articleQuestions("not-published"), []);
});

test("all reviewed definitions lead to their guide in article search even without a title match", () => {
  const list = articles.map(toArticleListItem);
  for (const topic of questionTopics) {
    const links = searchLearningLinks(topic.name);
    assert.ok(hrefs(links, "question").includes("/questions/" + topic.slug), topic.name);
    const guide = links.find(link => link.kind === "guide");
    assert.equal(guide?.articleId, topic.guideId, topic.name);
    const options = { query: topic.name, linkedArticleIds: [topic.guideId] };
    const results = filterArticleLibrary(list, options);
    assert.ok(results.some(item => getArticleRoute(item) === guide.href));
    assert.ok(hrefs(articleQuestions(topic.guideId), "question").includes("/questions/" + topic.slug));
  }
  assert.ok(!filterArticleLibrary(list, { query: "PPI", topic: "crypto", linkedArticleIds: ["VIP002"] })
    .some(article => article.id === "VIP002"));
  assert.ok(!getArticleFaqs(articles.find(item => item.id === "us-earnings-reading"), { includeGeneric: false })
    .some(faq => faq.question.includes("费率、活动和规则")));
});

test("supplementary guides keep their own questions outside the five primary tabs", () => {
  const ids = [...directory.items, ...directory.supplemental].map(item => item.id).sort();
  assert.deepEqual(ids, articles.map(article => article.id).sort());
  for (const extra of directory.supplemental) {
    const [link] = articleQuestions(extra.id);
    const q = new URL(link.href, "https://local.test").searchParams.get("q");
    assert.equal(searchQuestions(q).items[0]?.href, getArticleRoute(extra), extra.id);
    assert.ok(hrefs(searchLearningLinks(q), "guide").includes(extra.href));
  }
});

// A fixed set of editions keeps the two most recent matches reproducible as new notes arrive.
const records = load("lib/market-notes.json").filter(note =>
  ["甲骨文（ORCL）2027财年第二季度财报", "捷普（JBL）2027财年第一季度财报", "美国11月PPI与核心PPI"].includes(note.event));
// The site code and the reviewed Daily arrive in separate commits. Test the
// two-issuer case even before the second story is available on the site.
if (!records.some(row => row.slug === "jabil-fy2027-q1")) {
  records.push({
    date: "2026-12-16", event: "捷普（JBL）2027财年第一季度财报", stage: "preview",
    slug: "jabil-fy2027-q1", recordedAt: "2026-12-15T09:54:23Z",
    title: "捷普财报前瞻", summary: "资本开支和自由现金流", tags: ["美股财报","捷普 JBL"],
    sections: [], sources: [],
  });
}
const editions = createTsLoader({ "@/lib/market-notes.json": records });
const { marketStories } = editions("lib/market-notes.ts");
const { searchLearningLinks: search } = editions("lib/learning-links.ts");
const { getArticleMarketLinks } = editions("lib/market-article-links.ts");
const { questionMarketLinks } = editions("lib/question-markets.ts");
const { directory: archive } = editions("lib/daily-directory.ts");
const jbl = "/daily/jabil-fy2027-q1";
const orcl = "/daily/oracle-fy2027-q2";
const ppi = "/daily/us-ppi-2026-11";

test("company searches lead to the correct daily and its matching reading, not another issuer", () => {
  for (const [url, id, names] of [
    [jbl, "us-earnings-reading", ["捷普", "JBL", "jbl 财报", "Jabil", "捷普 JBL"]],
    [orcl, "ai-capex-chain-map", ["ORCL", "Oracle", "甲骨文财报"]],
  ]) {
    for (const name of names) {
      const links = search(name);
      assert.deepEqual(hrefs(links, "story"), [url], name);
      assert.deepEqual(hrefs(links, "guide"), [getArticleRoute({ id })], name);
      assert.ok(hrefs(links, "question").includes("/questions/free-cash-flow"));
    }
    const back = getArticleMarketLinks(id);
    assert.ok(hrefs(back, "story").includes(url));
    assert.deepEqual(hrefs(back, "day"), []);
  }
  assert.deepEqual(hrefs(search("AI"), "guide"), []);
});

test("indicator releases, earnings metrics, and unrelated topics stay separate in both directions", () => {
  for (const q of ["自由现金流", "FCF", "Free Cash Flow", "CapEx"]) {
    const urls = archive(marketStories, [], { q }).posts.map(post => post.href);
    assert.deepEqual(new Set(urls), new Set([jbl, orcl]), q);
    assert.deepEqual(hrefs(search(q), "story"), urls, q);
  }
  assert.deepEqual(hrefs(search("什么是核心ＰＰＩ？"), "story"), [ppi]);
  assert.deepEqual(hrefs(getArticleMarketLinks("VIP002"), "story"), [ppi]);
  assert.ok(questionMarketLinks("ppi").records.some(row => row.href === ppi));
  assert.deepEqual(hrefs(getArticleMarketLinks("us-earnings-reading"), "story").sort(), [jbl, orcl].sort());
  for (const q of ["CPI", "PCE", "C2C", "CRS"]) assert.deepEqual(hrefs(search(q), "story"), [], q);
  for (const q of ["C2C", "CRS"]) assert.deepEqual(hrefs(search(q), "day"), [], q);
});

test("a new retail note automatically connects to its question and article, without changing live data", () => {
  const event = load("lib/calendar-events.ts").calendarEvents.find(e => e.title === "美国11月零售销售" && e.date === "2026-12-16");
  const url = load("lib/market-calendar.ts").getMarketDayPath(event.date);
  const { searchLearningLinks: pending } = createTsLoader({ "@/lib/market-notes.json": [] })("lib/learning-links.ts");
  assert.deepEqual(hrefs(pending("零售数据"), "story"), []);
  assert.ok(hrefs(pending("零售数据"), "day").length);
  const withNote = createTsLoader({ "@/lib/market-notes.json": [{
    slug: "test-retail", event: event.title, date: event.date, stage: "preview", recordedAt: "2026-12-15T10:00:00Z",
    title: "测试手记", summary: "测试正文", sources: [], sections: [],
  }] });
  const links = withNote("lib/learning-links.ts").searchLearningLinks("零售数据");
  assert.deepEqual(hrefs(links, "story"), ["/daily/test-retail"]);
  assert.ok(!hrefs(links, "day").includes(url));
  assert.equal(withNote("lib/question-markets.ts").questionMarketLinks("retail-sales").storyHref, "/daily/test-retail");
  assert.ok(hrefs(withNote("lib/market-article-links.ts").getArticleMarketLinks("VIP002"), "story").includes("/daily/test-retail"));
});

test("the search endpoint returns only bounded public link metadata", async () => {
  const { GET } = editions("app/api/learning-links/route.ts");
  const read = q => GET({ nextUrl: new URL("https://local.test/?q=" + encodeURIComponent(q)) }).json();
  assert.deepEqual(await read(" "), []);
  assert.deepEqual(await read("x".repeat(101)), []);
  const links = await read("JBL");
  assert.ok(links.some(link => link.href === jbl));
  for (const link of links) {
    assert.match(link.href, /^\/(articles|questions|daily)[/?]/);
    assert.ok(Object.keys(link).every(key => ["kind", "title", "href", "meta", "articleId"].includes(key)));
  }
});
