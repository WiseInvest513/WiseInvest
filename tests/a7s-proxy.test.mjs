import assert from "node:assert/strict";
import test from "node:test";
import { loadTsModule } from "./helpers/load-ts-module.mjs";

const { GET } = loadTsModule("app/js/a7s.js/route.ts");
const { POST } = loadTsModule("app/api/event/route.ts");
const origin = "https://www.wise-invest.org";
const event = { s: "s_f2poxl46", n: "pageview", u: origin + "/articles#chapter-2", w: 400 };

function request(body = event, headers = {}) {
  return new Request(origin + "/api/event", {
    method: "POST",
    headers: { origin, "content-type": "text/plain;charset=UTF-8", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function production(t) {
  const { NODE_ENV, VERCEL_ENV } = process.env;
  process.env.NODE_ENV = process.env.VERCEL_ENV = "production";
  t.after(() => {
    for (const [key, value] of Object.entries({ NODE_ENV, VERCEL_ENV })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

test("same-origin script returns only JavaScript from the fixed SDK and ignores client credentials", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://a7s.ai/js/a7s-quality.js");
    assert.equal(options.credentials, "omit");
    assert.equal(options.redirect, "error");
    assert.deepEqual([...new Headers(options.headers)], []);
    return new Response("window.a7s.ready=1", {
      headers: { "Content-Type": "text/javascript; charset=utf-8", "Set-Cookie": "unsafe=x", "X-Internal": "private" },
    });
  });
  const res = await GET(new Request(origin + "/js/a7s.js?untrusted=ignore", {
    headers: { Cookie: "session=x", Authorization: "Bearer x" },
  }));
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "window.a7s.ready=1");
  assert.match(res.headers.get("content-type"), /^text\/javascript/);
  assert.equal(res.headers.get("set-cookie"), null);
  assert.equal(res.headers.get("x-internal"), null);

  fetch.mock.mockImplementation(async () => new Response("<html>error</html>", { headers: { "content-type": "text/html" } }));
  assert.equal((await GET()).status, 502);
});

test("quality markers share the page identifier and are not counted as another pageview", async (t) => {
  production(t);
  const q = "0123456789abcdef0123456789abcdef";
  const view = { ...event, q, f: 2 };
  const interaction = { s: event.s, n: "", u: origin, q, i: 1, v: "a".repeat(32) };
  const sent = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://a7s.ai/api/event");
    sent.push(JSON.parse(options.body));
    return new Response(null, { status: 204 });
  });
  assert.equal((await POST(request(view))).status, 204);
  assert.equal((await POST(request({ ...interaction, p: { extra: "discard" }, r: origin + "/login" }))).status, 204);
  for (const invalid of [{ i: 0 }, { q: "" }, { q: "invalid" }, { u: event.u }, { s: "wrong-site" }]) {
    assert.equal((await POST(request({ ...interaction, ...invalid }))).status, 400);
  }
  assert.deepEqual(sent, [view, interaction]);
});

test("browser event retains campaign, hash route and event data while removing credentials", async (t) => {
  production(t);
  let sent;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    sent = { url, ...options, payload: JSON.parse(options.body) };
    return new Response("internal response", { status: 202, headers: { "Set-Cookie": "upstream=x" } });
  });
  const res = await POST(request({
    ...event, n: "outbound", u: origin + "/articles?token=private&utm_source=news#/library",
    r: origin + "/reset-password?token=private2", p: { url: "https://example.org/help?token=private3" },
  }, { Cookie: "authjs.session-token=secret", Authorization: "Bearer secret", "X-Api-Key": "secret",
    "X-Forwarded-For": "untrusted", referer: origin + "/?private=true", "user-agent": "Browser" }));
  assert.equal(res.status, 202);
  assert.equal(await res.text(), "");
  assert.equal(res.headers.get("set-cookie"), null);
  assert.equal(sent.url, "https://a7s.ai/api/event");
  assert.equal(sent.method, "POST");
  assert.equal(sent.credentials, "omit");
  assert.equal(sent.redirect, "error");
  assert.deepEqual(Object.fromEntries(sent.headers), {
    "content-type": "text/plain;charset=UTF-8", origin, "user-agent": "Browser",
  });
  assert.deepEqual(sent.payload, { ...event, n: "outbound", u: origin + "/articles?utm_source=news#/library",
    r: origin + "/reset-password", p: { url: "https://example.org/help" } });
});

test("ordinary SDK form submissions preserve every byte, including attribution, current and future fields", async (t) => {
  production(t);
  const raw = JSON.stringify({
    ...event,
    n: "form_submit",
    u: origin + "/articles?q=%E7%BE%8E%E8%82%A1&tag=etf&code=lesson#/section?view=all",
    r: "https://newsletter.example.org/posts/one?utm_source=forum&article=127",
    p: { form: "newsletter", custom: "申请表" },
    v: "00112233445566778899aabbccddeeff",
    a: 1,
    future_sdk_field: [3, 4],
  }, null, 2) + "\n";
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 204 }));
  const result = await POST(request(raw, { "user-agent": "Example Browser", "x-forwarded-for": "198.51.100.13",
    "x-vercel-forwarded-for": "198.51.100.13", "x-real-ip": "198.51.100.13", "cf-connecting-ip": "198.51.100.13" }));
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(result.status, 204);
  const [, options] = fetch.mock.calls[0].arguments;
  assert.equal(options.body, raw);
  assert.equal(options.headers.get("User-Agent"), "Example Browser");
  for (const header of ["X-Forwarded-For", "X-Vercel-Forwarded-For", "X-Real-IP", "CF-Connecting-IP"]) {
    assert.equal(options.headers.get(header), null);
  }
});

test("OAuth code and URL fragment are scrubbed without dropping other SDK fields", async (t) => {
  production(t);
  const raw = { ...event, u: origin + "/oauth/callback?code=private&state=private&utm_medium=email#access_token=private",
    r: "https://news.example.org/page?utm_campaign=public", future_sdk_field: true };
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    assert.deepEqual(JSON.parse(options.body), { ...raw, u: origin + "/oauth/callback" });
    assert.ok(!options.body.includes("private"));
    return new Response(null, { status: 204 });
  });
  assert.equal((await POST(request(raw))).status, 204);
});

test("OAuth HTML pageviews retain both endpoint paths and strip the entire authorization transaction", async (t) => {
  production(t);
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 204 }));
  const result = await POST(request({
    ...event,
    u: origin + "/oauth/authorize?client_id=example&code_challenge=opaque&nonce=one&unknown=future#step",
    r: origin + "/api/auth/callback/github?code=code&callback=%2Faccount&new_param=value#extra",
  }));
  assert.equal(result.status, 204);
  assert.equal(fetch.mock.callCount(), 1);
  assert.deepEqual(JSON.parse(fetch.mock.calls[0].arguments[1].body), {
    ...event, u: origin + "/oauth/authorize", r: origin + "/api/auth/callback/github",
  });
});

test("event rejects unrelated origins, wrong site, bad payload, and wrong MIME before fetching", async (t) => {
  production(t);
  const fetch = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected upstream"); });
  assert.equal((await POST(request(event, { origin: "https://example.org" }))).status, 403);
  assert.equal((await POST(request(event, { "sec-fetch-site": "cross-site" }))).status, 403);
  assert.equal((await POST(request({ ...event, s: "another-site" }))).status, 400);
  assert.equal((await POST(request({ ...event, u: "https://example.org/" }))).status, 400);
  assert.equal((await POST(request("bad json"))).status, 400);
  assert.equal((await POST(request(event, { "content-type": "multipart/form-data" }))).status, 415);
  assert.equal((await POST(request("x".repeat(65537)))).status, 413);
  assert.equal(fetch.mock.callCount(), 0);
});

test("preview, development and loopback events never leave the application", async (t) => {
  production(t);
  const fetch = t.mock.method(globalThis, "fetch", () => { throw new Error("unexpected upstream"); });
  assert.equal((await POST(request(event, { host: "localhost:3038" }))).status, 204);
  process.env.VERCEL_ENV = "preview";
  assert.equal((await POST(request())).status, 204);
  process.env.VERCEL_ENV = "production";
  process.env.NODE_ENV = "development";
  assert.equal((await POST(request())).status, 204);
  assert.equal(fetch.mock.callCount(), 0);
});
