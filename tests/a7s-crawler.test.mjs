import assert from "node:assert/strict";
import test from "node:test";
import nextServer from "next/server.js";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const { NextRequest } = nextServer;
const origin = "https://www.wise-invest.org";
const crawler = "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)";
const key = "test-only-collector-key";

function configure(t, overrides = {}) {
  const env = { NODE_ENV: "production", VERCEL_ENV: "production", A7S_SECRET_KEY: key, ...overrides };
  for (const [name, value] of Object.entries(env)) {
    const previous = process.env[name];
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
    t.after(() => {
      if (previous === undefined) delete process.env[name];
      else process.env[name] = previous;
    });
  }
  return createTsLoader()("middleware.ts").middleware;
}

function visit(middleware, path, { method = "GET", headers = {}, site = origin } = {}) {
  const url = new URL(path, site);
  const request = new NextRequest(url, {
    method,
    headers: { host: url.host, accept: "text/html", "user-agent": crawler, ...headers },
  });
  const tasks = [];
  const response = middleware(request, { waitUntil(promise) { tasks.push(promise); } });
  assert.ok(response instanceof Response, "the middleware returns a response synchronously");
  return { response, tasks };
}

function collect(t) {
  const posts = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    posts.push(new Request(url, init));
    return new Response(null, { status: 202 });
  });
  return posts;
}

test("bot GET registers one authenticated background POST with Unix seconds and the original visit", async t => {
  const middleware = configure(t);
  const posts = collect(t);
  const start = Math.floor(Date.now() / 1000);
  const { response, tasks } = visit(middleware, "/articles?q=usdt&utm_source=x&token=private-token", {
    headers: {
      "x-forwarded-for": "203.0.113.8, 192.0.2.4",
      "x-real-ip": "192.0.2.4",
      referer: "https://reader.example/help?token=private-referrer",
      authorization: "Bearer private-browser-header",
      cookie: "session=private-browser-cookie",
    },
  });
  assert.equal(response.headers.get("x-middleware-next"), "1");
  assert.equal(tasks.length, 1);
  await Promise.all(tasks);
  assert.equal(posts.length, 1);
  const [post] = posts;
  assert.equal(post.url, "https://a7s.ai/api/collect");
  assert.equal(post.method, "POST");
  assert.equal(post.headers.get("authorization"), "Bearer " + key);
  assert.match(post.headers.get("content-type"), /^application\/json/);
  assert.equal(post.headers.get("cookie"), null);
  const { events } = await post.json();
  assert.equal(events.length, 1);
  const [event] = events;
  assert.ok(Number.isInteger(event.t) && event.t >= start && event.t <= Math.floor(Date.now() / 1000));
  assert.equal(event.u, origin + "/articles?q=usdt&utm_source=x");
  assert.equal(event.ua, crawler);
  assert.equal(event.ip, "203.0.113.8");
  assert.equal(event.r, "https://reader.example/help");
  assert.equal(event.st, 0, "the downstream page status is still unknown");
});

test("HEAD redirects and middleware 404s report their terminal status and preserve routing", async t => {
  const middleware = configure(t);
  const posts = collect(t);
  const apex = "https://wise-invest.org";
  const redirect = visit(middleware, "/articles/categories/offers", {
    method: "HEAD", site: apex, headers: { "x-real-ip": "203.0.113.9" },
  });
  assert.equal(redirect.response.status, 308);
  assert.equal(redirect.response.headers.get("location"), origin + "/articles/offers");
  const missingPath = "/articles/crypto/unknown-crawler-fixture";
  const missing = visit(middleware, missingPath);
  assert.equal(missing.response.status, 404);
  assert.equal(missing.response.headers.get("x-middleware-rewrite"), origin + "/404");
  assert.equal(redirect.tasks.length, 1);
  assert.equal(missing.tasks.length, 1);
  await Promise.all([...redirect.tasks, ...missing.tasks]);
  const events = (await Promise.all(posts.map(post => post.json()))).flatMap(body => body.events);
  assert.equal(events.length, 2);
  const byUrl = new Map(events.map(event => [event.u, event]));
  const fromApex = byUrl.get(apex + "/articles/categories/offers");
  assert.equal(fromApex?.st, 308);
  assert.equal(fromApex.ip, "203.0.113.9");
  assert.equal(fromApex.r, "");
  assert.equal(byUrl.get(origin + missingPath)?.st, 404);
});

test("human, preview-host, API, static, prefetch and non-reading requests skip collection", async t => {
  const middleware = configure(t);
  const posts = collect(t);
  for (const [path, init] of [
    ["/articles", { headers: { "user-agent": "Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36" } }],
    ["/articles", { site: "https://preview.example" }],
    ["/articles", { method: "POST" }],
    ["/api/event", {}],
    ["/_next/static/chunks/main.js", {}],
    ["/images/article.webp", {}],
    ["/articles", { headers: { "next-router-prefetch": "1" } }],
    ["/articles", { headers: { purpose: "prefetch" } }],
  ]) {
    const { tasks } = visit(middleware, path, init);
    assert.equal(tasks.length, 0, JSON.stringify([path, init]));
  }
  assert.equal(posts.length, 0);
});

for (const [scenario, overrides] of [
  ["absent server key", { A7S_SECRET_KEY: undefined }],
  ["development", { NODE_ENV: "development" }],
  ["Vercel preview", { VERCEL_ENV: "preview" }],
]) {
  test(scenario + " leaves bot visits unreported", t => {
    const middleware = configure(t, overrides);
    const posts = collect(t);
    const { response, tasks } = visit(middleware, "/articles");
    assert.equal(response.headers.get("x-middleware-next"), "1");
    assert.equal(tasks.length, 0);
    assert.equal(posts.length, 0);
  });
}

test("an unavailable collector cannot delay the response or reject waitUntil", async t => {
  const middleware = configure(t);
  let fail;
  const unavailable = new Promise((_, reject) => { fail = reject; });
  t.mock.method(globalThis, "fetch", () => unavailable);
  const { response, tasks } = visit(middleware, "/articles");
  assert.equal(response.headers.get("x-middleware-next"), "1");
  assert.equal(tasks.length, 1);
  fail(new Error("offline test collector"));
  await assert.doesNotReject(Promise.all(tasks));
});
