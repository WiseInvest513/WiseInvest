import assert from "node:assert/strict";
import test from "node:test";
import { loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { buildAccountSiteUpdates } = load("lib/account-site-updates.ts");
const { getAllArticles } = load("lib/articles.ts");
const articles = getAllArticles();

test("uses published metadata and canonical destinations, with planned content kept separate", () => {
  const feed = buildAccountSiteUpdates(articles, new Date("2026-12-11T00:00:00+08:00"));
  assert.ok(feed.recent.length);
  assert.ok(feed.recent.every(item => item.date <= "2026-12-11" && item.audience && item.href.startsWith("/articles/")));
  assert.ok(feed.recent.every(item => item.kind === "published" || item.kind === "updated"));
  assert.ok(feed.upcoming.every(item => item.kind === "planned" && item.date === null && item.href.startsWith("/articles/series/")));
});

test("an active benefit disappears at the end of its published Beijing date", () => {
  const getBenefit = (timestamp) => buildAccountSiteUpdates(articles, new Date(timestamp)).benefit;
  assert.match(getBenefit("2026-12-31T23:59:59+08:00").title, /致富证券/);
  assert.match(getBenefit("2027-01-01T00:00:00+08:00").title, /BIT/);
  assert.equal(getBenefit("2027-01-04T00:00:00+08:00"), null);
  assert.equal(buildAccountSiteUpdates([], new Date("2026-12-11T12:00:00+08:00")).benefit, null);
});
