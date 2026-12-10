import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const load = createTsLoader({
  "./invitation-activity.module.css": {}, "./invitations.module.css": {},
  "./invitation-record-list": { InvitationRecordList: () => null },
  "./withdrawal-form": { WithdrawalForm: () => null },
  "./share-link": { ShareLink: () => null },
  "./invitation-copy-library": { InvitationCopyLibrary: ({ updates }) =>
    createElement("span", {}, updates.map(update => update.title).join(" ")) },
});
const { AccountInvitationsView } = load("app/account/invitations/account-invitations-view.tsx");
const { getInvitationPreviewReport } = load("app/account/invitations/preview-data.ts");
const feed = {
  recent: [{ kind: "published", title: "已发布的教程", date: "2026-12-10" }], upcoming: [{ kind: "planned", title: "仍在筹备" }],
  vip: { kind: "vip", title: "已核实的会员更新", date: "2026-12-11" },
  benefit: { kind: "benefit", title: "已核实的渠道活动" },
};
const render = (report, siteUpdates = feed) =>
  renderToStaticMarkup(createElement(AccountInvitationsView, { report, siteUpdates }));

test("月度图逐项显示两期数量、增减和累计，低基数不生成百分比", () => {
  const report = getInvitationPreviewReport("referrals");
  const html = render(report);
  assert.match(html, /href="\/account\/invitations\?tab=referrals&amp;vip=1#invitation-records"[\s\S]*查看已成为 VIP 的好友/);
  assert.equal((html.match(/<figure\b/g) ?? []).length, 3);
  for (const text of ["+9 次", "新增 3 人", "新增 2 人", "21 次", "2026/11/01–11/11"]) assert.ok(html.includes(text), text);
  assert.doesNotMatch(html, /转化率|Infinity|NaN/);
  assert.match(html, /已核实的会员更新 已发布的教程/);
  assert.doesNotMatch(html, /仍在筹备/);
  report.monthly.current.clicks = 2;
  report.monthly.previous.vips = 2;
  const smallSample = render(report);
  assert.match(smallSample, /−3 次/);
  assert.match(smallSample, /持平/);
  assert.doesNotMatch(smallSample, /先挑一篇/);
  assert.match(smallSample, /已核实的会员更新/);
});

test("缺少当期福利时可保留常规邀请，零事件不生成伪比较", () => {
  const report = getInvitationPreviewReport("referrals");
  assert.match(render(report, { ...feed, vip: null }), /已核实的渠道活动/);
  assert.doesNotMatch(render(report, { ...feed, vip: null, benefit: null }), /已核实的/);
  for (const key of ["clicks", "registrations", "vips"]) {
    report.monthly.current[key] = 0;
    report.monthly.previous[key] = 0;
  }
  const html = render(report);
  assert.equal((html.match(/持平/g) ?? []).length, 3);
  assert.doesNotMatch(html, /stroke-dasharray|先挑一篇|转化率/);
});
