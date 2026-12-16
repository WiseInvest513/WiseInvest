import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const load = createTsLoader({
  "next/link": { default: ({ prefetch, ...props }) => createElement("a", props), __esModule: true },
  "next/image": { default: ({ unoptimized, ...props }) => createElement("img", props), __esModule: true },
  "@/components/community-dialog-button": { CommunityDialogButton: () => null },
  "@/components/copy-text-button": { CopyTextButton: ({ children }) => createElement("button", null, children) },
  "./member-center.module.css": { __esModule: true, default: {} },
});
const { VipMemberCenter } = load("app/account/vip/member-center.tsx");
const { marketStories } = load("lib/market-notes.ts");
const { MARKET_CALENDAR_VIP_URL } = load("lib/market-calendar.ts");

const render = (props = {}) => renderToStaticMarkup(createElement(VipMemberCenter, {
  tier: "VIP", accounts: [], entitlements: [], partners: [], contact: null,
  ...props,
}));

test("VIP 和 SVIP 的首屏以市场手记为先，保留周度观点、日历与群联系入口", () => {
  for (const tier of ["VIP", "VIP_PLUS"]) {
    const html = render({ tier });
    assert.doesNotMatch(html, /点位观察|href="\/point(?:\/|")|暂无有效计划|全部计划/);
    assert.ok(html.indexOf("最新市场手记") >= 0 && html.indexOf("最新市场手记") < html.indexOf("VIP 周度观点"));
    assert.ok(marketStories.some(story => html.includes(story.href)));
    assert.ok(html.includes(MARKET_CALENDAR_VIP_URL));
    assert.match(html, /market-calendar#calendar-agenda/);
    assert.equal(html.split("WiseInvest520").length - 1, 1);
  }
});

test("取消点位后仍按北京时间展示会员权益的有效期", () => {
  const html = render({
    entitlements: [{ key: "vip_group", id: "1", startsAt: new Date(0), expiresAt: new Date("2099-01-01T20:30:00Z") }],
  });
  assert.match(html, /有效至 2099\/01\/02 04:30（北京时间）/);
});

test("会员的补件入口保留渠道与备注，合作账号默认掩码，SVIP 无重复升级推广", () => {
  const html = render({
    tier: "VIP_PLUS",
    accounts: [{
      id: "demo", partner: { slug: "okx", name: "OKX", type: "EXCHANGE" },
      status: "NEEDS_REVIEW", externalIdentifier: "123456789", reviewNote: "请核对注册时间",
    }],
    entitlements: [
      { key: "vip_plus", id: "1", startsAt: new Date(0), expiresAt: null },
      { key: "expired-example", id: "2", startsAt: new Date(0), expiresAt: new Date(1) },
      { key: "future-example", id: "3", startsAt: new Date(Date.now() + 86400000), expiresAt: null },
    ],
  });
  assert.match(html, /核验待处理/);
  assert.match(html, /请核对注册时间/);
  assert.match(html, /href="\/vip\/apply\?partner=okx"/);
  assert.match(html, /<summary>1234\*\*\*\*6789 .*<\/summary><p>123456789<\/p>/);
  assert.match(html, /Wise SVIP 权益/);
  assert.doesNotMatch(html, /付费升级|expired-example|future-example/);
});

test("免登录会员演示不展示真实群联系人和点位", () => {
  const html = render({ preview: true });
  assert.match(html, /本地演示/);
  assert.match(html, /href="\/dev\/preview\/account\/vip#application"/);
  assert.doesNotMatch(html, /WiseInvest520|点位观察|href="\/point/);
});
