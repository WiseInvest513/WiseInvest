import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { wealthMethods, getWealthDirectoryItems, getWealthSearchLinks } = load("lib/wealth-methods.ts");
const { wealthMindset, wealthGuides } = load("lib/wealth-catalog.ts");
const { wealthFeatures, wealthHref, wealthStatus, selectWealthItems, wealthTerms, wealthTopics } = load("lib/wealth.ts");
const { getSearchResults } = load("lib/site-search.ts");
const { channelBenefitPolicies } = load("lib/registration-benefits.ts");
const { getAllArticles, getArticleRoute } = load("lib/articles.ts");
const { resolveArticleReadingLocation } = load("lib/article-reading-location.ts");
const now = Date.parse("2026-12-13T12:00:00+08:00");
const search = (q, topic = "") => selectWealthItems(wealthMethods, topic, q, now);
const contest = wealthMethods.find(item => item.id === "kraken-apac-2026-12");

test("the December pair has two distinct destinations and no duplicate rows", () => {
  const at = Date.parse("2026-12-21T12:00:00+08:00");
  const directory = getWealthDirectoryItems(at);
  const rows = selectWealthItems(directory, "", "", at);
  const picks = wealthFeatures(rows, at);
  assert.deepEqual(picks.map(item => item.id), ["chief-2026-12", "kraken-channel-2026-12"]);
  assert.deepEqual(rows.slice(0, 2), picks);
  assert.equal(new Set(rows.map(item => item.id)).size, rows.length);
  const [chief, kraken] = picks;
  assert.equal(wealthHref(chief), "/wealth/chief-2026-12");
  assert.equal(chief.reward, "最高 HK$888");
  assert.match(chief.rewardNote, /股票现金券/);
  assert.equal(kraken.reward, "10 USDC");
  assert.match(kraken.condition, /100 USDC.*100 USDC/);
  assert.equal(kraken.deadline, undefined);
  assert.equal(wealthHref(kraken), "/perk/crypto#product-kraken");
  assert.equal(kraken.channelOffer.vipHref, "/vip/apply?partner=kraken");
  assert.deepEqual(selectWealthItems(directory, "exchange", "海妖 入金", at), [kraken]);
  assert.deepEqual(selectWealthItems(directory, "broker", "", at), selectWealthItems(wealthMethods, "broker", "", at));
});

test("the pair retires when the lead ends without promoting another offer or an old Kraken campaign", () => {
  const at = Date.parse("2026-12-31T15:59:59.999Z");
  const directory = getWealthDirectoryItems(at);
  assert.equal(wealthFeatures(directory, at).length, 2);
  assert.deepEqual(wealthFeatures(directory, at + 1), []);
  assert.deepEqual(wealthFeatures(wealthMethods, now), []);
  const before = Date.parse("2026-12-02T15:59:59Z");
  assert.deepEqual(wealthFeatures(getWealthDirectoryItems(before), before), []);
});

test("Shanghai end dates include the last second and each campaign closes independently", () => {
  assert.equal(wealthStatus(contest, Date.parse("2026-12-03T10:59:59Z")), "upcoming");
  assert.equal(wealthStatus(contest, Date.parse("2026-12-03T11:00:00Z")), "active");
  assert.equal(wealthStatus(contest, Date.parse("2026-12-17T23:59:59.999Z")), "active");
  assert.equal(wealthStatus(contest, Date.parse("2026-12-18T00:00:00Z")), "ended");
  const fosun = wealthMethods.find(item => item.id === "fosun-2026-12-boost");
  assert.equal(wealthStatus(fosun, Date.parse("2026-12-20T15:59:59.999Z")), "active");
  assert.equal(wealthStatus(fosun, Date.parse("2026-12-20T16:00:00Z")), "ended");
  const rows = selectWealthItems(wealthMethods, "", "", Date.parse("2026-12-16T08:00:00+08:00"));
  assert.equal(rows.at(-1).id, "kraken-prop-2026-12");
  assert.ok(rows.indexOf(contest) < rows.findIndex(item => item.topic === "build"));
});

test("dated broker offers reuse policy conditions, and evergreen referrals stay out of the calendar", () => {
  const policies = Object.values(channelBenefitPolicies).flat();
  for (const item of wealthMethods.filter(item => item.topic === "broker")) {
    const policy = policies.find(p => p.id === item.id);
    assert.ok(policy?.endsOn);
    assert.equal(item.deadline, policy.endsOn);
    assert.equal(item.description, policy.benefits.summaryText);
    assert.equal(item.href, policy.benefits.detailsHref);
  }
  for (const policy of policies.filter(p => !p.endsOn)) {
    assert.ok(!wealthMethods.some(item => item.id === policy.id));
  }
});

test("global search and local filters handle joined brand names, tasks, Chinese and English", () => {
  for (const [q, id] of [
    ["海妖交易量", contest.id], ["海妖刷交易量", contest.id], ["ＫＲＡＫＥＮ 交易量", contest.id],
    ["复星返现", "fosun-2026-12-boost"], ["Fosun 开户奖励", "fosun-2026-12-boost"],
    ["Web3 悬赏", "superteam-earn"], ["Web3项目建设", "ethereum-grants"],
  ]) {
    assert.deepEqual(search(q).map(item => item.id), [id], q);
    const result = getSearchResults(getWealthSearchLinks(q), q).items[0];
    const url = new URL(result.href, "https://example.org");
    assert.equal(url.pathname, "/wealth");
    assert.deepEqual(search(url.searchParams.get("q") ?? "", url.searchParams.get("topic")).map(item => item.id), [id], q);
  }
  assert.equal(search("海妖", "broker").length, 0);
  assert.equal(search("不存在的项目名称").length, 0);
  assert.ok(search("Web3项目").some(item => item.topic === "build"));
  assert.ok(search("Web3项目").some(item => item.topic === "participate"));
  assert.equal(selectWealthItems(wealthMindset, "", "交易成本", now)[0].id, "crypto-cost-and-profit");
  assert.equal(getSearchResults(getWealthSearchLinks("财富思维"), "财富思维").items[0].href, "/wealth/mindset");
});

test("product cards have branded visuals, a category, a term, participation requirements and a reward", () => {
  for (const item of wealthMethods) {
    const picture = item.artwork ?? item.image;
    assert.ok(existsSync("public" + picture), picture);
    assert.ok(!picture.startsWith("/images/articles/covers/"), item.id);
    assert.ok(wealthTopics.find(topic => topic.id === item.topic)?.sector, item.id);
    assert.ok(Object.hasOwn(wealthTerms, item.term), item.id);
    assert.ok(item.mode && item.condition && item.reward && item.rewardNote, item.id);
  }
});

test("card filters combine search, sector and term, including on joined queries", () => {
  const ids = (topic, term, q) => selectWealthItems(wealthMethods, topic, q, now, term).map(item => item.id);
  assert.deepEqual(ids("broker", "short", "复星 现金券"), ["fosun-2026-12-boost"]);
  assert.deepEqual(ids("broker", "long", "复星"), []);
  assert.deepEqual(ids("", "", "加密短线 累计交易"), [contest.id]);
  assert.deepEqual(ids("participate", "project", "Web3 悬赏"), ["superteam-earn"]);
  assert.deepEqual(ids("participate", "long", "持续贡献"), ["ethereum-contributing"]);
});

test("directory links use real covers and public article routes, including valid heading anchors", () => {
  const articles = new Map(getAllArticles().map(article => [getArticleRoute(article), article]));
  const cards = [...wealthMethods, ...wealthMindset, ...Object.values(wealthGuides).flat()];
  for (const card of cards) {
    assert.ok(existsSync("public" + card.image), card.image);
    assert.ok(!("content" in card));
    if (card.source) {
      assert.equal(new URL(card.href).protocol, "https:");
      continue;
    }
    const article = articles.get(card.href.split("#")[0]);
    assert.ok(article, card.href);
    const { heading } = resolveArticleReadingLocation(article.content, card.href);
    if (card.href.includes("#")) assert.ok(heading, card.href);
    if (card === contest) assert.match(heading, /亚太交易赛/);
    if (card.topic === "broker") assert.ok(heading.includes(card.title.split("证券")[0].split(" ")[0]), card.title);
  }
});

test("a specific reward follows its product, while bare brand searches keep their normal order", () => {
  const entries = [
    { id: "platform", label: "复星证券", platformSlug: "fosun", group: "产品专题", priority: 90, description: "", searchText: "" },
    { id: "guide", label: "复星开户", group: "文章教程", priority: 70, description: "", searchText: "" },
  ];
  const ids = q => getSearchResults([...entries, ...getWealthSearchLinks(q)], q).items.map(item => item.id);
  assert.deepEqual(ids("复星返现"), ["platform", "wealth-broker", "guide"]);
  assert.deepEqual(ids("复星"), ["platform", "guide"]);
  assert.deepEqual(ids("复星开户"), ["platform", "guide"]);
});

test("every published activity has comparison or participation details, valid tutorials and a dated share link", () => {
  const { wealthDetails } = load("lib/wealth-details.ts");
  const { wealthShareText, wealthHref } = load("lib/wealth.ts");
  const routes = new Set(getAllArticles().map(a => getArticleRoute(a)));
  for (const item of wealthMethods) {
    const details = wealthDetails(item);
    assert.ok(details.steps.length > 0, item.id);
    assert.ok(details.caution);
    assert.equal(wealthHref(item), "/wealth/" + item.id);
    assert.ok(details.tutorials.length > 0);
    for (const tutorial of details.tutorials) assert.ok(routes.has(tutorial.href), tutorial.href);
    if (details.channel) assert.ok(routes.has(details.channel.tutorial), details.channel.tutorial);
    if (item.end) {
      assert.ok(details.tiers[details.initial], item.id);
      const active = wealthShareText(item, item.start);
      assert.ok(active.includes(item.startsOn) && active.includes(item.deadline));
      assert.ok(wealthShareText(item, item.end + 1).includes("本期已结束"));
    }
  }
});
