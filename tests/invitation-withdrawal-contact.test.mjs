import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

function createFixture(contact) {
  const writes = [];
  const load = createTsLoader({
    "./invitations.module.css": {},
    "./invitation-record-list.module.css": {},
    "./invitation-activity.module.css": {},
    "./invitation-copy-library.module.css": {},
    "./share-link.module.css": {},
    "@/lib/identity/current-user": { getCurrentWiseUser: async () => ({ id: "member" }) },
    "@/lib/invitations/payout-contact": { getInvitationPayoutContact: () => contact },
    "@/lib/prisma": { getPrisma: () => ({}) },
    "@/lib/invitations/ledger": {
      InvitationLedgerError: Error,
      requestInvitationWithdrawal: async (_db, payload) => {
        writes.push(payload);
        return { id: "receipt-1" };
      },
    },
    "next/cache": { revalidatePath() {} },
    "next/navigation": { redirect: path => { throw new Error(path); } },
  });
  const { AccountInvitationsView } = load("app/account/invitations/account-invitations-view.tsx");
  const { getInvitationPreviewReport } = load("app/account/invitations/preview-data.ts");
  const { requestWithdrawal } = load("app/account/invitations/actions.ts");
  const report = getInvitationPreviewReport("withdrawals");
  report.contactConfigured = Boolean(contact);
  report.contact = contact;
  report.balances[0].pending = 0;
  const render = () => renderToStaticMarkup(createElement(AccountInvitationsView, { report, invitationCode: "ABCDEF" }));
  const form = new FormData();
  form.set("requestKey", "38155fb3-4059-4db5-af7b-8372b850ab64");
  form.set("currency", "演示单位");
  form.set("contact", "表单伪造联系人");
  return { report, render, writes, submit: () => requestWithdrawal("", form) };
}

test("取消配置后，余额和旧单快照仍可查，页面和服务端均阻止新申请", async () => {
  const { report, render, writes, submit } = createFixture(null);
  report.withdrawals[0].contact = "原单示例联系人";
  const html = render();
  assert.match(html, /结算联系人尚未配置/);
  assert.match(html, /原单示例联系人/);
  assert.ok(html.includes(report.withdrawals[0].id));
  assert.doesNotMatch(html, /name="requestKey"/);
  assert.match(await submit(), /暂时无法提交新申请/);
  assert.equal(writes.length, 0);
});

test("已有联系人时可首次申请，服务端保存自己的配置，单据展示原快照或旧单兜底", async () => {
  const { report, render, writes, submit } = createFixture("当前示例联系人");
  report.withdrawals = [];
  assert.match(render(), /name="requestKey"/);
  assert.doesNotMatch(render(), /当前示例联系人/);
  await assert.rejects(submit(), /withdrawals&applied=receipt-1/);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].contact, "当前示例联系人");
  assert.equal(writes[0].userId, "member");
  const [receipt] = createFixture(null).report.withdrawals;
  receipt.contact = "原单示例联系人";
  report.withdrawals = [receipt];
  assert.match(render(), /原单示例联系人/);
  assert.doesNotMatch(render(), /当前示例联系人/);
  receipt.contact = null;
  assert.match(render(), /当前示例联系人/);
});
