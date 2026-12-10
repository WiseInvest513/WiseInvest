import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const load = createTsLoader({
  "./invitations.module.css": {},
  "./invitation-record-list.module.css": {},
});
const { getInvitationPreviewReport } = load("app/account/invitations/preview-data.ts");
const { InvitationRecordList } = load("app/account/invitations/invitation-record-list.tsx");
const path = "/dev/preview/account/invitations";
const render = (report) => renderToStaticMarkup(createElement(InvitationRecordList, { report, path, preview: true }));

test("invitation records distinguish current membership from reward status", () => {
  const html = render(getInvitationPreviewReport("referrals"));
  assert.match(html, /全部邀请[\s\S]*已成为 VIP[\s\S]*提现申请/);
  assert.match(html, /周宁[\s\S]*YD···0004[\s\S]*已注册/);
  assert.match(html, /李安[\s\S]*YD···0003[\s\S]*data-tier="VIP"[\s\S]*奖励已入账/);
  assert.match(html, /陈言[\s\S]*YD···0002[\s\S]*data-tier="VIP_PLUS"[\s\S]*SVIP[\s\S]*结算中/);
  assert.match(html, /<h3>好友<\/h3>[\s\S]*YD···0001/);
});

test("VIP view has its own active state, counts and stable pagination links", () => {
  const report = getInvitationPreviewReport("referrals", true);
  const html = render({ ...report, total: 25 });
  assert.equal(report.total, 3);
  assert.equal(report.registrations, 4);
  assert.match(html, /aria-current="page" href="[^\"]*tab=referrals&amp;vip=1#invitation-records">已成为 VIP/);
  assert.match(html, /tab=referrals&amp;page=2&amp;vip=1#invitation-records">下一页/);
  assert.match(html, /data-tier="VIP_PLUS"/);
  assert.doesNotMatch(html, /周宁|YD···0004/);
  assert.match(render({ ...report, total: 0, referrals: [] }), /还没有已成为 VIP 或 SVIP 的好友/);
  assert.match(render(getInvitationPreviewReport("withdrawals", true)), /aria-current="page" href="[^\"]*tab=withdrawals#invitation-records">提现申请/);
});

test("authenticated invitation route sends VIP filter and requested page to the account-scoped query", async () => {
  const reads = [];
  const loadRoute = createTsLoader({
    "@/lib/identity/current-user": { getCurrentWiseUser: async () => ({ id: "signed-in-account" }) },
    "@/lib/account-site-updates": { getAccountSiteUpdates: () => ({}) },
    "@/lib/invitations/codes": { getOrCreateInvitationCode: async () => "ABCDEF" },
    "@/lib/prisma": { getPrisma: () => ({}) },
    "@/lib/invitations/queries": {
      getAccountInvitations: async (id, options) => {
        reads.push({ id, options });
        return getInvitationPreviewReport(options.tab, options.vipOnly);
      },
    },
    "./account-invitations-view": { AccountInvitationsView: () => null },
    "../account-section-shell": { AccountSectionShell: ({ children }) => children },
    "./invitations.module.css": {},
  });
  const { default: Page } = loadRoute("app/account/invitations/page.tsx");
  await Page({ searchParams: Promise.resolve({ vip: "1", page: "2", userId: "other-account" }) });
  await Page({ searchParams: Promise.resolve({ tab: "withdrawals", vip: "1" }) });
  assert.deepEqual(reads, [
    { id: "signed-in-account", options: { tab: "referrals", page: 2, vipOnly: true } },
    { id: "signed-in-account", options: { tab: "withdrawals", page: 1, vipOnly: false } },
  ]);
});
