import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const load = createTsLoader({
  "next/link": { __esModule: true, default: ({ prefetch: _prefetch, ...props }) => createElement("a", props) },
  "./account-home-membership.module.css": { __esModule: true, default: new Proxy({}, { get: (_, key) => key }) },
});
const { AccountHomeMembership } = load("app/account/account-home-membership.tsx");
const render = props => renderToStaticMarkup(createElement(AccountHomeMembership, props));
const application = {
  partner: { slug: "wise-test", name: "合作平台" },
  reviewNote: "请补充开户时间。",
};

test("会员首页空状态只提供会员中心入口", () => {
  const html = render({ tier: "MEMBER" });
  assert.match(html, /暂无待处理事项/);
  assert.match(html, /href="\/account\/vip"/);
  assert.doesNotMatch(html, /vip\/apply|开始申请/);
});

test("会员审核待办显示核验说明并定位到原申请渠道", () => {
  for (const status of ["NEEDS_REVIEW", "REJECTED"]) {
    const html = render({ tier: "MEMBER", details: { latestApplication: { ...application, status } } });
    assert.match(html, /请补充开户时间。/);
    assert.match(html, /href="\/vip\/apply\?partner=wise-test#application"/);
    assert.match(html, status === "NEEDS_REVIEW" ? /补充申请资料/ : /重新提交申请/);
  }
});

test("已提交的申请显示审核状态和进度入口", () => {
  const html = render({ tier: "MEMBER", details: { latestApplication: { ...application, status: "PENDING" } } });
  assert.match(html, /审核中/);
  assert.match(html, /查看审核进度/);
  assert.match(html, /href="\/account\/vip"/);
});

test("活跃会员可以定位到联系资料，演示保持在只读本地页面", () => {
  const details = { contactIncomplete: true };
  const href = "/dev/preview/account/vip?tier=svip";
  assert.match(render({ tier: "VIP", details }), /href="#membership-contact"/);
  assert.match(render({ tier: "VIP_PLUS", details, previewHref: href }), /href="\/dev\/preview\/account\/vip\?tier=svip#member-benefits"/);
  assert.doesNotMatch(render({ tier: "MEMBER", details }), /填写联系信息/);
});
