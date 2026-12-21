import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTsLoader, loadTsModule } from "./helpers/load-ts-module.mjs";

const origin = "https://www.wise-invest.org";
const { POST } = loadTsModule("app/api/event/route.ts");
const { exchangePayload } = loadTsModule("lib/exchange-event-payload.ts");
const { exchangeAction } = loadTsModule("lib/exchange-events.ts");
const render = (component, props) => renderToStaticMarkup(createElement(component, props));
const load = createTsLoader({
  "./article-registration-card.module.css": {},
  "./article-vip-footer.module.css": {},
  "./vip-entry.module.css": {},
  "./platform-referral.module.css": {},
  "@/components/copy-text-button": {
    CopyTextButton: ({ tracking }) => createElement("button", { "data-track-copy": tracking?.exchange }),
  },
});
const { ArticleRegistrationCard } = load("components/article-registration-card.tsx");
const { ArticleVipFooter } = load("components/article-vip-footer.tsx");
const { PlatformStart } = load("app/platforms/platform-referral.tsx");
const { getPlatform } = load("lib/platforms.ts");

test("six account brands tag copy separately from signup; cards, wallets and tutorial-only links stay separate", () => {
  for (const slug of ["binance", "bitget", "okx", "gate", "bybit", "kraken"]) {
    const href = slug === "gate" ? undefined : "https://example.org/signup/private";
    const article = render(ArticleRegistrationCard, { title: `注册 ${slug} 账户`, code: "example", href });
    const platform = render(PlatformStart, {
      platform: getPlatform(slug), invitation: { code: "example", registration: href },
      tutorialHref: "/articles", tutorialLabel: "学习", audience: "新手",
    });
    for (const [placement, html] of Object.entries({ platform, article })) {
      assert.ok(html.includes(`data-track-copy="${slug}"`), slug);
      assert.equal((html.match(/data-a7s-event=/g) ?? []).length, href ? 1 : 0);
      if (href) {
        assert.ok(html.includes(`data-a7s-event="exchange_${slug}_register_click"`));
        assert.ok(html.includes(`data-a7s-prop-placement="${placement}"`));
      }
    }
  }
  for (const title of ["申请 Gate Card", "注册 Bybit Card 账户", "注册 Bitget Wallet", "注册 OKX 钱包", "注册 BIT 账户"]) {
    assert.doesNotMatch(render(ArticleRegistrationCard, { title, code: "example", href: "https://example.org/" }), /data-track-copy|data-a7s-event/);
  }
  const footer = render(ArticleVipFooter);
  assert.match(footer, /data-a7s-prop-placement="footer"/);
  assert.match(footer, /exchange_kraken_register_click/);
  assert.doesNotMatch(footer, /exchange_gate_register_click|exchange_bit_register_click/);
});

test("a denied clipboard, non-channel copy or unavailable analytics cannot add a copy event", async (t) => {
  const events = [];
  const { CopyTextButton } = createTsLoader({ react: { useState: () => [false, () => {}] } })("components/copy-text-button.tsx");
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  t.after(() => {
    for (const [name, old] of [["window", originalWindow], ["navigator", originalNavigator]]) {
      if (old) Object.defineProperty(globalThis, name, old);
      else delete globalThis[name];
    }
  });
  const win = {
    performance: { getEntriesByType: () => [{ name: origin + "/platforms/crypto-exchanges?gclid=private#private" }] },
    location: { origin }, setTimeout() {}, a7s: (...args) => events.push(args),
  };
  const clipboard = { writeText: async () => { throw Error("denied"); } };
  Object.defineProperty(globalThis, "window", { value: win, configurable: true });
  Object.defineProperty(globalThis, "navigator", { value: { clipboard }, configurable: true });
  const click = tracking => CopyTextButton({ value: "private", tracking }).props.onClick();
  const tracking = exchangeAction("gate", "article");
  await click(tracking);
  clipboard.writeText = async () => {};
  await click();
  assert.equal(events.length, 0);
  await click(tracking);
  win.a7s = () => { throw Error("unavailable"); };
  await click(tracking);
  assert.deepEqual(events, [["exchange_gate_copy", { exchange: "gate", placement: "article", landing: "/platforms/crypto-exchanges", campaign: "yes" }]]);
});

test("only the public action attribution reaches A7s, with no visitor ID, URL parameters, referral code or external URL", async t => {
  const original = { NODE_ENV: process.env.NODE_ENV, VERCEL_ENV: process.env.VERCEL_ENV };
  process.env.NODE_ENV = process.env.VERCEL_ENV = "production";
  t.after(() => {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const sent = [];
  t.mock.method(globalThis, "fetch", async (_, options) => {
    sent.push(JSON.parse(options.body));
    return new Response(null, { status: 204 });
  });
  const send = (payload) => POST(new Request(origin + "/api/event", {
    method: "POST", body: JSON.stringify(payload), headers: { origin, "content-type": "application/json" },
  }));
  const event = {
    n: "exchange_kraken_register_click", s: "s_f2poxl46",
    u: origin + "/articles/crypto/binance-register?ref=private#private",
    r: "https://www.google.com/search?q=private", v: "private", w: 900, a: 1, private: "private",
    p: { exchange: "kraken", placement: "footer", landing: "/platforms/binance", code: "private", url: "https://example.org/private" },
  };
  assert.equal((await send(event)).status, 204);
  assert.deepEqual(sent, [{
    s: event.s, n: event.n, u: origin + "/articles/crypto/binance-register", a: 1,
    p: { exchange: "kraken", placement: "footer", landing: "/platforms/binance", source: "google" },
  }]);
  for (const change of [
    { u: origin + "/admin/users/private" }, { n: "exchange_fake_copy" }, { p: null },
    { p: { ...event.p, placement: "platform" } }, { p: { ...event.p, exchange: "bybit" } },
  ]) assert.equal((await send({ ...event, ...change })).status, 400);
  assert.equal(sent.length, 1);

  const page = new URL(event.u);
  for (const landing of ["/i/private", "/articles/crypto/private", "/platforms/gate?code=private", "https://example.org/private"]) {
    const payload = exchangePayload({ ...event, r: "https://google.com.unrelated.example/", p: { ...event.p, landing } }, page);
    assert.equal(payload.p.landing, "unknown");
    assert.equal(payload.p.source, "external");
  }
  assert.equal(exchangePayload({ ...event, p: { ...event.p, campaign: "yes" } }, page).p.source, "campaign");
});
