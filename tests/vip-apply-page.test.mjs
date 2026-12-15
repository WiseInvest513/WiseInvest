import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import test from "node:test";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

async function page(partner, { user = null, options } = {}) {
  const load = createTsLoader({
    "@/lib/prisma": { isDatabaseConfigured: () => false },
    "@/lib/identity/current-user": { getCurrentWiseUser: async () => user },
    ...(options && { "@/lib/vip/application-options": { getVipApplicationOptions: async () => options } }),
    "next/navigation": { useRouter: () => ({}) },
    "@/components/vip-entry.module.css": {},
    "./apply.module.css": {},
    "./platform-picker.module.css": {},
  });
  const Page = load("app/vip/apply/page.tsx").default;
  return renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ partner }) }));
}

test("visitors select one enabled platform before seeing a login or any application fields", async () => {
  const html = await page();
  assert.match(html, /aria-current="step"[^>]*><span>1<\/span>选择平台/);
  for (const slug of ["bit", "bit-securities", "kraken", "other"]) {
    assert.ok(html.includes(`href="/vip/apply?partner=${slug}#application"`));
  }
  for (const href of ["/perk/broker", "/perk/crypto", "/account/vip", "/guide/exchange-referral"]) {
    assert.ok(html.includes(`href="${href}"`));
  }
  assert.doesNotMatch(html, /<form|<textarea|登录 Wise ID/);
});

test("deep links use each account's own rules, preserve the platform on login or signup, and allow changing it", async () => {
  for (const [slug, required, excluded] of [
    ["bit-securities", /券商账户 ID/, /10000U|交易所 UID/],
    ["bit", /10000U 合约交易/, /券商账户 ID|WISE666/],
    ["kraken", /邀请任务/, /1000U|10000U/],
    ["other", /平台名称、账户标识/, /10000U|券商账户 ID/],
  ]) {
    const html = await page(slug);
    assert.match(html, required);
    assert.doesNotMatch(html, excluded);
    assert.ok(html.includes('href="/vip/apply#application"'));
    for (const action of ["login", "register"]) {
      assert.ok(html.includes(`href="/${action}?callbackUrl=%2Fvip%2Fapply%3Fpartner%3D${slug}"`));
    }
    assert.doesNotMatch(html, /<form|<textarea/);
  }
});

test("invalid or disabled platform falls back to the catalogue, and an empty catalogue cannot accept a submission", async () => {
  const unknown = await page("unknown");
  assert.match(unknown, /暂未开放申请/);
  assert.doesNotMatch(unknown, /partner=unknown|<form/);
  const empty = await page("binance", { options: [] });
  assert.match(empty, /暂时没有开放核验的平台/);
  assert.doesNotMatch(empty, /选择其他平台|<form|搜索平台|10000U/);
});

test("signed-in users see their latest matching review status and a single matching form without private review notes", async () => {
  const user = { partnerAccounts: [
    { partner: { slug: "binance", name: "Binance 币安" }, status: "PENDING" },
    { partner: { slug: "okx", name: "OKX 欧易" }, status: "NEEDS_REVIEW", reviewNote: "private-review-note" },
  ] };
  assert.match(await page(undefined, { user }), /无需重复提交/);
  const html = await page("okx", { user });
  assert.match(html, /需要补充资料/);
  assert.match(html, /仅支持 18 位数字/);
  assert.match(html, /注册时间与渠道/);
  assert.match(html, /个人微信号/);
  assert.match(html, /提交审核/);
  assert.doesNotMatch(html, /private-review-note|无需重复提交|搜索平台|登录 Wise ID/);
  assert.equal(html.match(/<form\b/g)?.length, 1);
});
