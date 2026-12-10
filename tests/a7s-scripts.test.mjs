import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import nextServer from "next/server.js";
import { createTsLoader, loadTsModule } from "./helpers/load-ts-module.mjs";

const { A7sScripts } = loadTsModule("components/a7s-scripts.tsx");
const { buildContentSecurityPolicy } = loadTsModule("lib/security/content-security-policy.ts");

function assertOneAnalyticsPairInHead(document) {
  const tags = html => [...html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)]
    .map(match => match[0])
    .filter(tag => tag.includes("window.a7s=") || tag.includes('src="/js/a7s.js"'));
  const expected = tags(renderToStaticMarkup(createElement(A7sScripts)));
  assert.equal(expected.length, 2);
  const head = document.match(/<head>([\s\S]*?)<\/head>/)?.[1];
  assert.ok(head);
  assert.deepEqual(tags(head), expected);
  assert.deepEqual(tags(document), expected);
}

test("the whole site root document includes one analytics pair in its head", () => {
  const blank = () => null;
  const slot = ({ children }) => children;
  const font = () => ({ variable: "font" });
  const load = createTsLoader({
    "./globals.css": {},
    "next/font/google": { Inter: font, Nunito: font, Playfair_Display: font },
    "@/components/navbar": { Navbar: blank },
    "@/components/footer": { Footer: blank },
    "@/components/site-content": { SiteContent: slot },
    "@/components/theme-provider": { ThemeProvider: slot },
    "@vercel/analytics/next": { Analytics: blank },
    "sonner": { Toaster: blank },
    "next/script": blank,
  });
  const RootLayout = load("app/layout.tsx").default;
  assertOneAnalyticsPairInHead(renderToStaticMarkup(createElement(RootLayout, null, "Home")));
});

test("only the visible OAuth consent response includes the same pair and preserves its form and CSP", async () => {
  const { NextRequest } = nextServer;
  const site = "https://www.wise-invest.org";
  const client = {
    enabled: true, name: "Fixture", allowedScopes: ["openid"],
    allowedRedirectUris: ["https://client.example/callback"], requirePkce: true,
  };
  let session = { user: { id: "fixture-user" } };
  const load = createTsLoader({
    "@/auth": { auth: async () => session },
    "@/lib/prisma": { getPrisma: () => ({ ssoClient: { findUnique: async () => client } }) },
  });
  const { GET } = load("app/oauth/authorize/route.ts");
  const params = new URLSearchParams({
    client_id: "fixture-client", response_type: "code", scope: "openid",
    redirect_uri: client.allowedRedirectUris[0], state: "state-1", nonce: "nonce-1",
    code_challenge: "fixture-challenge", code_challenge_method: "S256",
  });
  const request = () => new NextRequest(site + "/oauth/authorize?" + params);
  const consent = await GET(request());
  assert.equal(consent.status, 200);
  assert.match(consent.headers.get("content-type"), /^text\/html/);
  assert.equal(consent.headers.get("content-security-policy"), buildContentSecurityPolicy(["https://client.example"]));
  assert.equal(consent.headers.get("cache-control"), "no-store");
  const document = await consent.text();
  assertOneAnalyticsPairInHead(document);
  assert.match(document, /<form action="\/oauth\/authorize" method="post">/);
  assert.match(document, /name="code_challenge" value="fixture-challenge"/);
  assert.match(document, /name="state" value="state-1"/);

  session = null;
  const login = await GET(request());
  assert.equal(login.status, 303);
  assert.equal(new URL(login.headers.get("location")).pathname, "/login");
  assert.equal(await login.text(), "");
  const error = await GET(new NextRequest(site + "/oauth/authorize"));
  assert.equal(error.status, 400);
  assert.match(error.headers.get("content-type"), /^application\/json/);
  assert.equal((await error.json()).error, "unsupported_response_type");
});

test("the initial HTML queues calls before the deferred SDK and keeps a loaded tracker", () => {
  const html = renderToStaticMarkup(createElement("head", null, createElement(A7sScripts)));
  const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 2);
  const [, attrs, queue] = scripts[0];
  assert.equal(attrs, "");
  const sdkTag = scripts[1][1];
  assert.match(sdkTag, /\bsrc="\/js\/a7s\.js"/);
  assert.match(sdkTag, /\bdefer=""/);
  assert.match(sdkTag, /\bdata-site="s_f2poxl46"/);
  assert.match(sdkTag, /\bdata-api="\/api\/event"/);
  assert.match(sdkTag, /\bdata-scroll-depth=""/);
  assert.match(sdkTag, /\bdata-outbound-links=""/);
  assert.match(sdkTag, /\bdata-file-downloads=""/);
  assert.match(sdkTag, /\bdata-form-submissions=""/);
  assert.match(sdkTag, /\bdata-hash-routing=""/);

  const window = {};
  runInNewContext(queue, { window });
  window.a7s("example", 1);
  runInNewContext(queue, { window });
  window.a7s("example", 2);
  assert.deepEqual(Array.from(window.a7s.q, args => Array.from(args)), [["example", 1], ["example", 2]]);
  const loaded = () => {};
  window.a7s = loaded;
  runInNewContext(queue, { window });
  assert.equal(window.a7s, loaded);
});

test("existing CSP permits both same-origin endpoints and preserves the separate OAuth policy", async () => {
  const headers = await loadTsModule("next.config.ts").default.headers();
  const rule = headers.find(({ headers }) => headers.some(({ key }) => key === "Content-Security-Policy"));
  assert.ok(rule.source.includes("?!oauth/authorize"));
  const csp = rule.headers.find(({ key }) => key === "Content-Security-Policy").value;
  const consentCsp = buildContentSecurityPolicy(["https://client.example"]);
  const scripts = policy => policy.split("; ").find(value => value.startsWith("script-src "));
  assert.match(scripts(csp), /'self'/);
  assert.equal(scripts(csp), scripts(consentCsp));
  assert.match(csp, /connect-src 'self'/);
  assert.ok(!csp.includes("a7s.ai"));
  assert.ok(csp.split("; ").includes("form-action 'self'"));
  assert.ok(consentCsp.split("; ").includes("form-action 'self' https://client.example"));
  assert.ok(!consentCsp.includes("a7s.ai"));
});
