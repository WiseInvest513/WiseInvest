import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

function fixture({ signedIn = true, available = true, broken = false } = {}) {
  const calls = [];
  const at = new Date();
  const saved = [
    { id: "article", contentType: "ARTICLE", contentKey: "legacy", href: "/legacy-etf", title: "old title", summary: "old summary", favoritedAt: at, lastViewedAt: at },
    { id: "series", contentType: "ARTICLE", contentKey: "/articles/series/etf", href: "/articles/series/etf", title: "ETF 系列", summary: "ETF", favoritedAt: at, lastViewedAt: null },
    { id: "category", contentType: "ARTICLE_CATEGORY", contentKey: "etf", href: "/articles/categories/etf", title: "ETF", summary: "ETF", favoritedAt: at, lastViewedAt: null },
  ];
  const prisma = {
    userContentItem: { findMany: async args => { calls.push(["favorites", args]); if (broken) throw Error("db"); return saved; } },
    userArticleProgress: { findMany: async args => { calls.push(["reading", args]); return [{ articleId: "etf-a", lastReadAt: at, completedAt: at }]; } },
  };
  const load = createTsLoader({
    "next/server": { NextResponse: { json: (value, options) => Response.json(value, options) } },
    "@/auth": { auth: async () => signedIn ? { user: { id: "alice" } } : null },
    "@/lib/prisma": { getPrisma: () => prisma, isDatabaseConfigured: () => available },
    "@/lib/articles": { getAllArticles: () => [{ id: "etf-a", title: "ETF 入门", body: "private article body must not be returned" }], getArticleRoute: () => "/articles/etf/intro" },
    "@/lib/account-reading-server": { getReadingCatalog: () => [{ id: "etf", href: "/articles/series/etf", chapters: [{ id: "etf-a" }] }], savedContentMetadata: href => href === "/legacy-etf" ? { href: "/articles/etf/intro", title: "ETF 入门", category: "etf" } : null },
    "@/lib/article-taxonomy": { getArticleTaxonomyFields: () => ({ domainId: "etf" }), primaryArticleDomains: [{ id: "etf", title: "ETF 投资", entryPath: "/articles/categories/etf", description: "ETF" }], getDomainTopics: () => [{ id: "basics", title: "基础", entryPath: "/articles/categories/etf/basics", description: "基础", entryArticleIds: ["etf-a"] }] },
    "@/lib/article-covers": { getArticleListCover: () => "/images/etf.webp" },
  });
  return { api: load("app/api/account/favorite-insights/route.ts"), calls };
}

test("insights are private, scoped to the session, complete across pages, and canonicalized before deduplication", async () => {
  const { api, calls } = fixture();
  const response = await api.GET();
  assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "private, no-store");
  for (const [, args] of calls) {
    assert.equal(args.where.userId, "alice"); assert.equal(args.take, undefined); assert.equal(args.skip, undefined);
    assert.doesNotMatch(JSON.stringify(args.select), /password|email|body|secret/i);
  }
  assert.deepEqual(calls[0][1].where.contentType.in, ["ARTICLE", "ARTICLE_CATEGORY"]);
  const data = await response.json();
  assert.deepEqual(data.summary.distribution, { article: 1, series: 1, category: 1 });
  assert.equal(data.summary.readCount, 1); assert.equal(data.summary.favoriteCount, 2);
  assert.equal(data.summary.deduplicatedFavorites, 1);
  assert.doesNotMatch(JSON.stringify(data), /private article body|alice|legacy-etf/);
});

test("signed-out and unavailable database states never masquerade as empty user activity", async () => {
  const signedOut = fixture({ signedIn: false });
  assert.equal((await signedOut.api.GET()).status, 401); assert.deepEqual(signedOut.calls, []);
  const unavailable = fixture({ available: false });
  assert.equal((await unavailable.api.GET()).status, 503); assert.deepEqual(unavailable.calls, []);
  const broken = fixture({ broken: true });
  assert.equal((await broken.api.GET()).status, 503);
});
