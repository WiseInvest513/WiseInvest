import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import ts from "typescript";
const root = process.cwd();
function load(file, overrides = {}) {
  if (file.endsWith(".json")) {
    return { __esModule: true, default: JSON.parse(fs.readFileSync(path.join(root, file), "utf8")) };
  }
  const mod = { exports: {} };
  const source = ts.transpileModule(
    fs.readFileSync(path.join(root, file), "utf8"),
    {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
      },
    },
  ).outputText;
  new Function("require", "module", "exports", source)(
    (name) => {
      if (name in overrides) return overrides[name];
      if (name === "next/server")
        return {
          NextResponse: { json: (value, init) => Response.json(value, init) },
        };
      const extension = name.endsWith(".json") ? "" : ".ts";
      if (name.startsWith("@/")) return load(name.slice(2) + extension, overrides);
      if (name.startsWith("."))
        return load(path.join(path.dirname(file), name + extension), overrides);
      throw new Error(`Unexpected dependency ${name}`);
    },
    mod,
    mod.exports,
  );
  return mod.exports;
}
const { buildReadingSeries, groupConnectedSites, safeSiteOrigin } = load(
  "lib/account-reading.ts",
);
const chapter = (id) => ({
  id,
  title: id,
  stage: "第一阶段",
  href: `/articles/bank/${id}?series=one`,
});
const catalog = [
  {
    id: "one",
    title: "系列一",
    href: "/articles/series/one",
    chapters: ["a", "b"].map(chapter),
    planned: 3,
  },
];
const record = (id, complete = false, seriesId = "one") => ({
  articleId: id,
  seriesId,
  href: `/articles/bank/${id}?series=${seriesId}&fromSeries=parent&fromStage=start#h-2`,
  lastReadAt: "2026-12-06T00:00:00.000Z",
  completedAt: complete ? "2026-12-06T00:00:00.000Z" : null,
});

test("visited pages never imply completion and preserve the actual resume context", () => {
  const [s] = buildReadingSeries(catalog, [record("a")]);
  assert.equal(s.done, 0);
  assert.equal(s.complete, false);
  assert.equal(s.total, 2);
  assert.equal(s.resumeHref, record("a").href);
});
test("all published chapters complete, but planned chapters do not inflate the denominator", () => {
  const [s] = buildReadingSeries(catalog, [
    record("a", true),
    record("b", true),
    record("deleted", true),
  ]);
  assert.equal(s.complete, true);
  assert.equal(s.percent, 100);
  assert.equal(s.total, 2);
  assert.equal(s.planned, 3);
});
test("finishing a chapter continues to the first unread lesson; undo restores incomplete", () => {
  assert.equal(
    buildReadingSeries(catalog, [record("a", true)])[0].resume.id,
    "b",
  );
  assert.equal(
    buildReadingSeries(catalog, [record("a", true), record("b")])[0].complete,
    false,
  );
  assert.equal(buildReadingSeries(catalog, []).length, 0);
});
test("finishing a chapter resumes at the next unfinished chapter in route order", () => {
  const longer = [{ ...catalog[0], chapters: ["a", "b", "c"].map(chapter) }];
  const latest = record("b", true);
  const [next] = buildReadingSeries(longer, [latest]);
  assert.equal(next.resume.id, "c");
  assert.equal(next.resumeHref, "/articles/bank/c?series=one&fromSeries=parent&fromStage=start");

  const [wrapped] = buildReadingSeries(longer, [record("c", true)]);
  assert.equal(wrapped.resume.id, "a");
});
test("newest actual history merges canonical aliases without erasing older completion", () => {
  const article = { id: "us-stock-first-order", categoryId: "investing" };
  const { getArticleRoute } = load("lib/article-routes.ts");
  const { getReadingHistoryVisits, mergeReadingHistory } = load("lib/account-reading-server.ts", {
    "@/lib/article-library": { articleSeries: [] },
    "@/lib/articles": { getAllArticles: () => [article], getArticleRoute },
    "@/lib/article-series": { resolveArticleSeries: () => undefined },
    "@/lib/article-covers": {},
    "@/lib/article-taxonomy": {},
  });
  const href = getArticleRoute(article);
  const lastReadAt = "2026-12-11T16:30:00.000Z";
  const completedAt = "2026-12-10T08:00:00.000Z";
  const viewed = getReadingHistoryVisits([
    { href: "https://other.example" + href, lastViewedAt: new Date("2026-12-11T17:00:00.000Z") },
    { href: "/articles/investing/how-to-place-your-first-us-stock-order?unsupported=1#h-2", lastViewedAt: new Date(lastReadAt) },
    { href, lastViewedAt: new Date(completedAt) },
  ]);
  assert.deepEqual(viewed, [{ articleId: article.id, seriesId: null, href: href + "#h-2", lastReadAt }]);
  const merged = mergeReadingHistory([
    { articleId: article.id, seriesId: null, href, lastReadAt: completedAt, completedAt },
  ], viewed);
  assert.deepEqual(merged, [{ ...viewed[0], completedAt }]);

  const seriesHref = href + "?series=first-trade#h-2";
  const seriesPosition = { articleId: article.id, seriesId: "first-trade", href: seriesHref, lastReadAt: completedAt, completedAt };
  assert.deepEqual(mergeReadingHistory([seriesPosition], [{ ...viewed[0], href }]), [{ ...seriesPosition, lastReadAt }]);
  assert.deepEqual(mergeReadingHistory([seriesPosition], [{ ...viewed[0], seriesId: "first-trade", href: href + "?series=first-trade#h-0" }]), [{ ...seriesPosition, lastReadAt }]);
});
test("overlapping series retain independent locations instead of disappearing after switching series", () => {
  const other = {
    ...catalog[0],
    id: "two",
    chapters: [{ ...chapter("a"), href: "/articles/bank/a?series=two" }],
  };
  const rows = buildReadingSeries(
    [...catalog, other],
    [record("a", true, "two")],
    [record("a", false, "one")],
  );
  assert.equal(rows.length, 2);
  assert.equal(rows.find((s) => s.id === "one").resume.id, "b");
  assert.equal(rows.find((s) => s.id === "two").complete, true);
});
test("SSO groups actual exchanged codes, uses latest scopes and rejects unsafe site links", () => {
  const client = {
    name: "Site",
    enabled: true,
    allowedRedirectUris: ["https://site.example/callback"],
  };
  const input = {
    clientId: "site",
    client,
    redirectUri: client.allowedRedirectUris[0],
    scope: "openid email",
  };
  const sites = groupConnectedSites([
    { ...input, consumedAt: new Date("2026-12-01") },
    { ...input, scope: "openid profile", consumedAt: new Date("2026-12-06") },
    { ...input, clientId: "unconsumed", consumedAt: null },
  ]);
  assert.equal(sites.length, 1);
  assert.deepEqual(sites[0].scopes, ["openid", "profile"]);
  assert.equal(sites[0].origin, "https://site.example");
  assert.match(sites[0].firstLoginAt, /2026-12-01/);
  assert.equal(safeSiteOrigin("javascript:alert(1)"), null);
  assert.equal(safeSiteOrigin("https://a@site.example"), null);
  assert.equal(
    groupConnectedSites([
      {
        ...input,
        redirectUri: "https://unregistered.example/cb",
        consumedAt: new Date(),
      },
    ])[0].origin,
    null,
  );
});

function apiFixture({ userId = "alice", available = true } = {}) {
  const calls = [];
  const saved = new Map();
  const visits = new Map();
  const article = { id: "a", categoryId: "bank", title: "Article", content: "## One\n## Two\n```sh\n# Code\n```\n  ### Three" };
  const prisma = {
    userArticleProgress: {
      async findMany(args) {
        calls.push(["progress-list", args]);
        return [...saved.values()].filter(
          (r) => r.userId === args.where.userId,
        );
      },
      async upsert(args) {
        calls.push(["upsert", args]);
        const key = JSON.stringify(args.where.userId_articleId);
        const previous = saved.get(key);
        const value = previous
          ? { ...previous, ...args.update }
          : { lastReadAt: new Date(), completedAt: null, ...args.create };
        saved.set(key, value);
        return value;
      },
      async update({ where, data }) {
        const key = JSON.stringify(where.userId_articleId);
        const value = { ...saved.get(key), ...data };
        saved.set(key, value);
        return value;
      },
    },
    userSeriesProgress: {
      async findMany(args) {
        calls.push(["visits", args]);
        return [...visits.values()].filter(
          (r) => r.userId === args.where.userId,
        );
      },
      async upsert(args) {
        calls.push(["series-upsert", args]);
        const key = JSON.stringify(args.where.userId_seriesId);
        visits.set(key, visits.has(key) ? { ...visits.get(key), ...args.update } : args.create);
      },
    },
    userContentItem: {
      async findMany(args) {
        calls.push(["favorites", args]);
        return [];
      },
      async count(args) {
        calls.push(["count", args]);
        return 25;
      },
    },
    ssoAuthorizationCode: {
      async findMany(args) {
        calls.push(["sites", args]);
        return [];
      },
    },
    async $transaction(callback) {
      return callback(prisma);
    },
  };
  const overrides = {
    "@/auth": { auth: async () => (userId ? { user: { id: userId } } : null) },
    "@/lib/prisma": {
      isDatabaseConfigured: () => available,
      getPrisma: () => {
        calls.push(["db"]);
        return prisma;
      },
    },
    "@/lib/articles": {
      getAllArticles: () => [article],
      getArticleRoute: () => "/articles/bank/abcdefgh",
    },
    "@/lib/article-series": {
      resolveArticleSeries: id => id === "one" ? { id: "one" } : null,
      getSeriesReadingState: () => ({
        chapters: [
          { articleId: "a", href: "/articles/bank/abcdefgh?series=one" },
        ],
      }),
    },
    "@/lib/account-reading-server": {
      mergeReadingHistory: (records) => records,
      getReadingHistoryVisits: (rows) => rows,
      savedContentMetadata: () => null,
      matchingContentKeys: () => ["/articles/bank/abcdefgh"],
    },
  };
  return {
    calls,
    saved,
    progress: load("app/api/account/reading-progress/route.ts", overrides),
    sites: load("app/api/account/sites/route.ts", overrides),
    favorites: load("app/api/account/content-library/route.ts", overrides),
  };
}
const request = (body) =>
  new Request("https://www.wise-invest.org/api/account/reading-progress", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
test("all account endpoints reject anonymous callers before accessing persistence", async () => {
  const f = apiFixture({ userId: null });
  assert.equal((await f.progress.GET()).status, 401);
  assert.equal((await f.progress.POST(request({}))).status, 401);
  assert.equal((await f.sites.GET()).status, 401);
  assert.equal(
    (
      await f.favorites.GET(
        new Request(
          "https://www.wise-invest.org/api/account/content-library?view=favorites",
        ),
      )
    ).status,
    401,
  );
  assert.deepEqual(f.calls, []);
});
test("progress uses authenticated identity, canonical context, and visit never clears completedAt", async () => {
  const f = apiFixture();
  const body = {
    userId: "bob",
    articleId: "a",
    href: "/articles/bank/abcdefgh?series=one&evil=secret#h-2",
    action: "complete",
  };
  assert.equal((await f.progress.POST(request(body))).status, 200);
  assert.equal(
    (await f.progress.POST(request({ ...body, action: "visit" }))).status,
    200,
  );
  let saved = [...f.saved.values()][0];
  assert.equal(saved.userId, "alice");
  assert.ok(saved.completedAt);
  assert.equal(saved.href, "/articles/bank/abcdefgh?series=one#h-2");
  await f.progress.POST(request({ ...body, action: "uncomplete" }));
  assert.equal([...f.saved.values()][0].completedAt, null);
  const result = await f.progress.GET();
  assert.match(result.headers.get("cache-control"), /no-store/);
  assert.deepEqual((await result.json()).viewed, []);
  assert.equal(
    f.calls.find((c) => c[0] === "progress-list")[1].where.userId,
    "alice",
  );
});
test("ordinary opens and completion preserve the last verified heading and resume returns its title", async () => {
  const fixture = apiFixture();
  const href = "/articles/bank/abcdefgh";
  const send = (action, location) => fixture.progress.POST(request({ articleId: "a", action, href: location }));
  const readResume = async () => (await (await fixture.progress.GET(new Request(
    "https://www.wise-invest.org/api/account/reading-progress?view=resume",
  ))).json()).resume;
  assert.equal((await send("visit", href + "?series=one#h-2")).status, 200);
  await send("visit", href);
  await send("visit", href + "?series=one#h-999");
  await send("complete", href);
  assert.deepEqual(await readResume(), { articleId: "a", href: href + "?series=one#h-2", heading: "Three" });
  assert.ok([...fixture.saved.values()][0].completedAt);

  const record = [...fixture.saved.values()][0];
  const visit = fixture.calls.filter(([name]) => name === "series-upsert").at(-1)[1].create;
  record.href = href + "?series=one#h-999";
  record.lastReadAt = new Date(visit.lastReadAt.getTime() + 1_000);
  assert.deepEqual(await readResume(), { articleId: "a", href: href + "?series=one", heading: null });
});
test("invalid article IDs, external hrefs and invalid actions cannot write progress", async () => {
  for (const body of [
    null,
    {
      articleId: "a",
      href: "https://evil.example/articles/bank/abcdefgh",
      action: "complete",
    },
    {
      articleId: "missing",
      href: "/articles/bank/abcdefgh",
      action: "complete",
    },
    { articleId: "a", href: "/articles/bank/abcdefgh", action: "delete" },
  ]) {
    const f = apiFixture();
    assert.equal((await f.progress.POST(request(body))).status, 400);
    assert.deepEqual(f.calls, []);
  }
});
test("favorites paginate/search/sort within only the signed-in account, SSO selects no secrets", async () => {
  const f = apiFixture();
  const response = await f.favorites.GET(
    new Request(
      "https://www.wise-invest.org/api/account/content-library?view=favorites&page=3&q=银行&sort=oldest&userId=bob",
    ),
  );
  assert.equal(response.status, 200);
  const args = f.calls.find((c) => c[0] === "favorites")[1];
  assert.equal(args.where.userId, "alice");
  assert.equal(args.where.OR[0].title.contains, "银行");
  assert.equal(args.skip, 8);
  assert.equal(args.take, 4);
  assert.equal(args.orderBy[0].favoritedAt, "asc");
  assert.equal((await response.json()).count, 25);
  await f.sites.GET();
  const sso = f.calls.find((c) => c[0] === "sites")[1];
  assert.equal(sso.where.userId, "alice");
  assert.deepEqual(sso.where.consumedAt, { not: null });
  assert.doesNotMatch(
    JSON.stringify(sso.select),
    /codeHash|clientSecret|nonce|codeChallenge|password/,
  );
});
test("unavailable persistence is an explicit retryable error, not empty account data", async () => {
  const f = apiFixture({ available: false });
  assert.equal((await f.progress.GET()).status, 503);
  assert.equal((await f.sites.GET()).status, 503);
  assert.equal(
    (
      await f.favorites.GET(
        new Request(
          "https://www.wise-invest.org/api/account/content-library?view=favorites",
        ),
      )
    ).status,
    503,
  );
});
test("legacy auto-view storage is preserved but not silently imported as completed", () => {
  const lib = load("lib/article-series-progress.ts");
  const store = new Map([["wise-series-read-v1", '["a"]']]);
  assert.equal(
    lib.readSeriesProgressIds({ getItem: (key) => store.get(key) ?? null })
      .size,
    0,
  );
  assert.equal(store.get("wise-series-read-v1"), '["a"]');
});
