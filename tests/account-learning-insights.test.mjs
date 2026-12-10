import assert from "node:assert/strict";
import test from "node:test";
import { loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { summarizeLearningDay, summarizeLearningInsights } = load("lib/account-learning-insights.ts");

const firstVisit = "2026-12-08T09:00:00.000Z";
const laterVisit = "2026-12-10T09:00:00.000Z";
const latestVisit = "2026-12-11T09:00:00.000Z";

const topic = (domain, id, entryArticleIds) => ({
  id,
  title: id,
  href: `/articles/categories/${domain}/${id}`,
  description: `${id} 目录介绍`,
  entryArticleIds,
});
const category = (id, topics) => ({
  id,
  title: id,
  href: `/articles/categories/${id}`,
  description: `${id} 目录介绍`,
  topics,
});
const article = (id, domainId, topicId) => ({
  id,
  title: id,
  href: `/articles/${domainId}/${id}`,
  domainId,
  topicId,
});
const record = (articleId, completedAt = null, lastReadAt = firstVisit) => ({
  articleId,
  lastReadAt,
  completedAt,
});

const crypto = category("crypto", [
  topic("crypto", "basics", ["draft", "bitcoin", "compound-btc"]),
  topic("crypto", "transfers", ["transfers"]),
]);
const etf = category("etf", [topic("etf", "funds", ["funds", "premium"])]);
const guides = [
  article("compound-btc", "crypto", "basics"),
  article("bitcoin", "crypto", "basics"),
  article("transfers", "crypto", "transfers"),
  article("funds", "etf", "funds"),
  article("premium", "etf", "funds"),
];

test("counts distinct eligible articles and does not turn series visits or deleted articles into completions", () => {
  const draft = { ...article("draft", "crypto", "basics"), href: "/articles/draft" };
  const status = summarizeLearningInsights(
    [record("bitcoin", firstVisit), record("bitcoin", firstVisit, laterVisit),
      record("deleted", latestVisit), record("draft", latestVisit)],
    [crypto, etf],
    [...guides, guides[1], draft],
    [
      { articleId: "bitcoin", lastReadAt: latestVisit },
      { articleId: "transfers", lastReadAt: latestVisit },
      { articleId: "deleted", lastReadAt: latestVisit },
    ],
  );
  const [cryptoStatus, etfStatus] = status.categories;
  assert.equal(status.visited, 2);
  assert.equal(status.completed, 1);
  assert.equal(status.inProgress, 1);
  assert.equal(cryptoStatus.total, 3);
  assert.equal(cryptoStatus.visited, 2);
  assert.equal(cryptoStatus.inProgress, 1);
  assert.equal(cryptoStatus.remaining, 2);
  assert.equal(cryptoStatus.topics[1].completed, 0);
  assert.equal(etfStatus.visited, 0);
  assert.deepEqual(status.topCategories.map((item) => item.id), ["crypto"]);
});

test("uses the latest completion state, including marking an article unread, without using series visits as completion state", () => {
  const status = summarizeLearningInsights(
    [
      record("bitcoin", firstVisit),
      record("bitcoin", null, laterVisit),
      record("funds", laterVisit, laterVisit),
      record("funds", null),
    ],
    [crypto, etf],
    guides,
    [{ articleId: "funds", lastReadAt: latestVisit }],
  );
  assert.equal(status.completed, 1);
  assert.equal(status.categories[0].completed, 0);
  assert.equal(status.categories[0].next.id, "bitcoin");
  assert.equal(status.categories[1].completed, 1);
  assert.equal(status.categories[1].next.id, "premium");
});

test("orders unread suggestions by directory entry guides and resumes the most recently visited incomplete guide", () => {
  const empty = summarizeLearningInsights([], [crypto, etf], guides);
  assert.deepEqual(empty.topCategories, []);
  assert.equal(empty.categories[0].description, crypto.description);
  assert.equal(empty.categories[0].topics[0].description, crypto.topics[0].description);
  assert.equal(empty.categories[0].next.id, "bitcoin");
  assert.equal(empty.categories[0].topics[0].next.id, "bitcoin");

  const active = summarizeLearningInsights(
    [record("bitcoin"), record("compound-btc", null, laterVisit)],
    [crypto, etf],
    guides,
    [{ articleId: "transfers", lastReadAt: latestVisit }],
  );
  assert.equal(active.categories[0].next.id, "transfers");
  assert.equal(active.categories[0].topics[0].next.id, "compound-btc");
  assert.equal(active.categories[0].topics[1].next.id, "transfers");
});

test("ranks by distinct completed articles, and leaves no next suggestion when a category is complete", () => {
  const status = summarizeLearningInsights(
    [
      record("bitcoin", firstVisit), record("bitcoin", firstVisit, laterVisit),
      record("funds", firstVisit), record("premium", firstVisit),
    ],
    [crypto, etf],
    guides,
    [
      { articleId: "compound-btc", lastReadAt: laterVisit },
      { articleId: "transfers", lastReadAt: latestVisit },
    ],
  );
  assert.deepEqual(status.topCategories.map((item) => item.id), ["etf", "crypto"]);
  const etfStatus = status.categories[1];
  assert.equal(etfStatus.remaining, 0);
  assert.equal(etfStatus.next, null);
  assert.equal(etfStatus.topics[0].next, null);
});

test("visible topics use the primary domain and topic assignments without promoting secondary or auxiliary content", () => {
  const auxiliary = article("guide", "site-guides", "site-guides-help");
  const unrelatedTopic = { ...article("foreign-topic", "etf", "transfers"), secondaryTopicIds: ["transfers"] };
  const status = summarizeLearningInsights(
    [record("guide", firstVisit), record("foreign-topic")],
    [crypto, etf],
    [...guides, auxiliary, unrelatedTopic],
  );
  assert.equal(status.completed, 1);
  assert.deepEqual(status.categories.map((item) => item.id), ["crypto", "etf"]);
  assert.equal(status.categories[0].topics[1].total, 1);
  assert.equal(status.categories[1].topics[0].total, 2);
  assert.equal(status.categories[1].total, 3);
});

test("today separates recorded opens and completion marks across Beijing midnight", () => {
  const beforeMidnight = "2026-12-11T15:59:59.999Z";
  const afterMidnight = "2026-12-11T16:00:00.000Z";
  const now = new Date("2026-12-11T17:00:00.000Z");
  const reading = (item, lastReadAt, completedAt = null) => ({
    articleId: item.id, seriesId: null, href: item.href, lastReadAt, completedAt,
  });
  const [btc, bitcoin, transfers, funds, premium] = guides;
  const status = summarizeLearningDay(
    [
      reading(btc, beforeMidnight, beforeMidnight),
      reading(bitcoin, afterMidnight, afterMidnight),
      reading(funds, now.toISOString(), now.toISOString()),
      reading(transfers, afterMidnight, afterMidnight),
      reading(transfers, "2026-12-11T16:30:00.000Z"),
      reading(premium, "2026-12-11T17:00:01.000Z", "2026-12-11T17:00:01.000Z"),
    ],
    [
      { ...reading(btc, "2026-12-12T00:30:00+08:00"), href: btc.href + "?series=crypto#h-2" },
      reading(btc, afterMidnight),
      reading(bitcoin, afterMidnight),
      reading(transfers, beforeMidnight),
      reading(premium, "2026-12-11T17:00:01.000Z"),
      { articleId: "deleted", href: "/articles/crypto/deleted", lastReadAt: afterMidnight, seriesId: null },
    ],
    [...guides, btc],
    now,
  );
  assert.equal(status.viewed, 2);
  assert.equal(status.completed, 2);
  assert.deepEqual(status.items.map((item) => [item.article.id, Boolean(item.viewedAt), Boolean(item.completedAt)]), [
    ["funds", false, true],
    ["compound-btc", true, false],
    ["bitcoin", true, true],
  ]);
  assert.equal(status.items[1].href, btc.href + "?series=crypto#h-2");
  assert.deepEqual(summarizeLearningDay([], [], guides, now), { items: [], viewed: 0, completed: 0 });
});

test("the chart gives overseas preparation its own slice without counting it twice", () => {
  const transferTopic = topic("cross-border", "cross-border-transfer", ["wire"]);
  const preparation = topic("cross-border", "cross-border-preparation", ["phone"]);
  const crossBorder = category("cross-border", [transferTopic, preparation]);
  const wire = article("wire", crossBorder.id, transferTopic.id);
  const phone = article("phone", crossBorder.id, preparation.id);
  const wifi = article("wifi", crossBorder.id, preparation.id);
  const status = summarizeLearningInsights(
    [record("wire", firstVisit), record("phone", laterVisit), record("funds")],
    [crossBorder, etf],
    [...guides, wire, phone, wifi, phone],
  );
  assert.equal(status.categories[0].total, 3);
  assert.equal(status.categories[0].completed, 2);
  assert.equal(status.categories[0].topics[1].completed, 1);
  assert.deepEqual(status.distribution.map((entry) => [entry.id, entry.completed, entry.total]), [
    ["cross-border", 1, 1], ["overseas", 1, 2], ["etf", 0, 2],
  ]);
  assert.equal(status.distribution[1].topicId, preparation.id);
  assert.equal(status.distribution[1].categoryId, crossBorder.id);
});
