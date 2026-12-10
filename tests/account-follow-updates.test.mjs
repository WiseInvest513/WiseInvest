import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { createTsLoader, loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { accountFollowTopics, buildAccountFollowUpdates, isAccountFollowTopic } = load("lib/account-follow-updates.ts");
const { getArticleRoute } = load("lib/article-routes.ts");
const { getArticleTaxonomy } = load("lib/article-taxonomy.ts");
const { getAllArticles } = load("lib/articles.ts");
const now = new Date("2026-12-11T00:30:00+08:00");

test("uses only the primary taxonomy and recent published canonical articles", () => {
  assert.deepEqual(accountFollowTopics.map(topic => topic.id), ["etf", "us-stocks", "crypto", "cross-border", "ai"]);
  const articles = getAllArticles();
  const [updated, future, futureUpdate, outsideWindow, newlyPublished, fourth] = articles.filter(article => getArticleTaxonomy(article.id)?.domainId === "etf");
  const crypto = articles.find(article => getArticleTaxonomy(article.id)?.domainId === "crypto");
  const inputs = [
    { ...fourth, date: "2026-12-08", updated: null },
    { ...updated, date: "2026-10-01", updated: "2026-12-11" },
    { ...future, date: "2026-12-12", updated: null },
    { ...futureUpdate, date: "2026-12-09", updated: "2026-12-20" },
    { ...crypto, date: "2026-12-11", updated: null },
    { ...outsideWindow, date: "2026-11-10", updated: null },
    { ...newlyPublished, date: "2026-12-10", updated: null },
  ];
  const updates = buildAccountFollowUpdates(inputs, ["etf", "offers"], now);
  assert.deepEqual(updates.map(({ href, kind, date }) => [href, kind, date]), [
    [getArticleRoute(updated), "updated", "2026-12-11"],
    [getArticleRoute(newlyPublished), "published", "2026-12-10"],
    [getArticleRoute(futureUpdate), "published", "2026-12-09"],
  ]);
  assert.ok(updates.every(update => Object.keys(update).length === 5 && update.topicId === "etf"));
  assert.deepEqual(buildAccountFollowUpdates(inputs, [], now), []);
});

function fixture({ signedIn = true, available = true } = {}) {
  const data = new Map([["alice", new Set()], ["bob", new Set(["crypto"])]]);
  const calls = [];
  const run = operation => Object.assign(operation, { then: (resolve, reject) => Promise.resolve().then(operation).then(resolve, reject) });
  const prisma = {
    userTopicFollow: {
      findMany: ({ where: { userId } }) => run(() => {
        calls.push(["read", userId]);
        return [...data.get(userId)].map(topicId => ({ topicId }));
      }),
      createMany: ({ data: [{ userId, topicId }], skipDuplicates }) => run(() => {
        assert.equal(skipDuplicates, true);
        calls.push(["add", userId, topicId]);
        data.get(userId).add(topicId);
      }),
      deleteMany: ({ where: { userId, topicId } }) => run(() => {
        calls.push(["remove", userId, topicId]);
        data.get(userId).delete(topicId);
      }),
    },
    async $transaction(operations) {
      return operations.map(operation => operation());
    },
  };
  const loadApi = createTsLoader({
    "next/server": { NextResponse: { json: Response.json } },
    "@/auth": { auth: async () => signedIn ? { user: { id: "alice" } } : null },
    "@/lib/prisma": { getPrisma: () => prisma, isDatabaseConfigured: () => available },
    "@/lib/account-follow-updates": {
      isAccountFollowTopic,
      getAccountFollowSnapshot: followedTopicIds => ({ followedTopicIds, updates: [] }),
    },
  });
  return { api: loadApi("app/api/account/follow-updates/route.ts"), calls, data };
}

function patch(body, contentType = "application/json") {
  return new Request("http://wise.example/api/account/follow-updates", {
    method: "PATCH", headers: { "content-type": contentType }, body: JSON.stringify(body),
  });
}

test("follow mutations are private, idempotent, and use the session account only", async () => {
  const { api, calls, data } = fixture();
  const before = await api.GET();
  assert.equal(before.headers.get("cache-control"), "private, no-store");
  assert.deepEqual((await before.json()).followedTopicIds, []);
  assert.deepEqual((await (await api.PATCH(patch({ topicId: "etf", followed: true, userId: "bob" }))).json()).followedTopicIds, ["etf"]);
  assert.deepEqual((await (await api.PATCH(patch({ topicId: "etf", followed: true }))).json()).followedTopicIds, ["etf"]);
  assert.deepEqual((await (await api.GET()).json()).followedTopicIds, ["etf"]);
  assert.deepEqual((await (await api.PATCH(patch({ topicId: "etf", followed: false }))).json()).followedTopicIds, []);
  assert.ok(calls.every(([, userId]) => userId === "alice"));
  assert.deepEqual([...data.get("bob")], ["crypto"]);
});

test("rejects unauthenticated and invalid mutations without touching storage", async () => {
  const anonymous = fixture({ signedIn: false });
  assert.equal((await anonymous.api.GET()).status, 401);
  assert.equal((await anonymous.api.PATCH(patch({ topicId: "etf", followed: true }))).status, 401);
  assert.deepEqual(anonymous.calls, []);
  const invalid = fixture();
  assert.equal((await invalid.api.PATCH(patch({ topicId: "offers", followed: true }))).status, 400);
  assert.equal((await invalid.api.PATCH(patch({ topicId: "etf", followed: "true" }))).status, 400);
  assert.equal((await invalid.api.PATCH(patch({ topicId: "etf", followed: true }, "text/plain"))).status, 400);
  assert.deepEqual(invalid.calls, []);
  assert.equal((await fixture({ available: false }).api.GET()).status, 503);
});

test("signed-in shell shows loading, and preview renders manageable topics without authenticated data", () => {
  const loadPanel = createTsLoader({ "./account-follow-updates.module.css": {} });
  const { AccountFollowUpdatesPanel } = loadPanel("app/account/account-follow-updates-panel.tsx");
  const shell = renderToStaticMarkup(createElement(AccountFollowUpdatesPanel, { topics: accountFollowTopics }));
  assert.match(shell, /正在读取关注的更新/);
  const preview = renderToStaticMarkup(createElement(AccountFollowUpdatesPanel, {
    topics: accountFollowTopics,
    previewData: { followedTopicIds: ["etf"], updates: [] },
  }));
  assert.match(preview, /管理关注/);
  assert.match(preview, /关注的主题近 30 天没有新发布或有更新的文章/);
  assert.doesNotMatch(preview, /正在读取/);
});
