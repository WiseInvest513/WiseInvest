import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const { buildInvitationShareCopy } = createTsLoader()("lib/invitations/share-copy.ts");
const localOrigin = "http://127.0.0.1:3038";
const invite = { invitationCode: "QZXABC", origin: localOrigin };
const update = {
  kind: "published", title: "钱包备份指南", summary: "说明钱包的备份步骤。", audience: "第一次创建钱包的读者",
  href: "/articles/crypto/wallet-backup", date: "2026-12-11",
};
const vip = {
  kind: "vip", title: "Wise VIP 常规服务", summary: "可以跟进公开权益说明里列出的观察清单和会员社群。",
  href: "/vip#vip-services", date: null,
};

test("免费注册、会员申请和单条更新生成各自可发送的文案", () => {
  const registration = buildInvitationShareCopy({ ...invite, variant: "register" });
  const membership = buildInvitationShareCopy({ ...invite, variant: "vip", services: vip });
  const article = buildInvitationShareCopy({ ...invite, variant: "update", update });
  for (const text of [registration, membership, article]) {
    assert.equal(text.split("\n").at(-1), localOrigin + "/register?ref=QZXABC");
  }
  assert.match(registration, /免费注册 Wise ID.*收藏文章、保存学习进度/);
  assert.doesNotMatch(registration, /审核|VIP/);
  assert.match(membership, /已有符合条件.*审核通过后开通会员/);
  assert.match(membership, /Wise VIP 不收取会员费/);
  assert.match(membership, /https:\/\/www\.wise-invest\.org\/vip\/apply/);
  assert.match(membership, /观察清单和会员社群/);
  assert.doesNotMatch(membership, /刚发布|最近更新/);
  assert.match(article, /刚发布了「钱包备份指南」/);
  assert.match(article, /适合第一次创建钱包的读者/);
  assert.match(article, /https:\/\/www\.wise-invest\.org\/articles\/crypto\/wallet-backup/);
});

test("示例只能生成无效注册域名，邀请链接仅在正式域名或本机生成", () => {
  const demo = buildInvitationShareCopy({ variant: "register" });
  assert.match(demo, /注册链接仅供演示/);
  assert.equal(demo.split("\n").at(-1), "https://example.invalid/register?ref=ABCDEF");
  const official = buildInvitationShareCopy({ ...invite, variant: "register", origin: "https://other.example" });
  assert.equal(official.split("\n").at(-1), "https://www.wise-invest.org/register?ref=QZXABC");
});

test("活动与 VIP 动态有各自的说明，站外和会员账户路径不会写入文案", () => {
  const text = update => buildInvitationShareCopy({ ...invite, variant: "update", update });
  const announcement = text({ ...vip, date: "2026-12-11" });
  assert.match(announcement, /发布了这条动态/);
  assert.match(announcement, /https:\/\/www\.wise-invest\.org\/vip#vip-services/);
  assert.match(text({ ...update, kind: "benefit" }), /整理了这项当期活动/);
  assert.doesNotMatch(text({ ...update, href: "//external.example/articles/guide" }), /external\.example/);
  assert.doesNotMatch(text({ ...vip, href: "/account/vip/content" }), /\/account\/vip\/content/);
});

test("首次渲染直接展示两种邀请文案和近期更新的选择列表", () => {
  const load = createTsLoader({ "./invitation-copy-library.module.css": {} });
  const { InvitationCopyLibrary } = load("app/account/invitations/invitation-copy-library.tsx");
  const html = renderToStaticMarkup(createElement(InvitationCopyLibrary, {
    updates: [update, { title: "另一条更新", date: "2026-12-10" }], vipServices: vip,
  }));
  for (const text of ["邀请注册", "免费加入VIP", "分享近期更新", "2026-12-11", "另一条更新", "第一次创建钱包的读者"]) {
    assert.ok(html.includes(text), text);
  }
  assert.match(html, /aria-label="复制分享这条更新文案"/);
  assert.doesNotMatch(html, /<details/);
});

// Exercise the actual action callbacks with fake clipboard, no live sends.
function copyRegistration(props, writeText) {
  const feedback = mock.fn();
  const load = createTsLoader({
    "./invitation-copy-library.module.css": {},
    react: { useRef: value => ({ current: value }), useEffect: () => {}, useState: value => [value, feedback] },
  });
  const { InvitationCopyLibrary } = load("app/account/invitations/invitation-copy-library.tsx");

  function find(node, predicate) {
    if (Array.isArray(node)) return node.map(item => find(item, predicate)).find(Boolean);
    if (!node?.props) return;
    return predicate(node) ? node : find(node.props.children, predicate);
  }

  const card = find(InvitationCopyLibrary({ updates: [update], ...props }), node => node.props.title === "邀请注册");
  const button = find(card.type(card.props), node => node.props["aria-label"] === "复制邀请注册文案");

  return {
    feedback,
    async click() {
      const globals = Object.entries({
        window: { location: { origin: localOrigin } },
        navigator: { clipboard: { writeText } },
      });
      const originals = globals.map(([name]) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
      for (const [name, value] of globals) Object.defineProperty(globalThis, name, { configurable: true, value });
      try {
        await button.props.onClick();
      } finally {
        for (const [name, original] of originals) {
          if (original) Object.defineProperty(globalThis, name, original);
          else delete globalThis[name];
        }
      }
    },
  };
}

test("正式文案与本地示例都由复制按钮触发，保留各自的链接", async () => {
  const write = mock.fn();
  const live = copyRegistration(invite, write);
  const demo = copyRegistration({}, write);
  assert.equal(write.mock.callCount(), 0);
  await live.click();
  await demo.click();
  assert.deepEqual(write.mock.calls.map(call => call.arguments[0]), [
    buildInvitationShareCopy({ ...invite, variant: "register" }), buildInvitationShareCopy({ variant: "register" }),
  ]);
});

test("系统拒绝剪贴板权限时请求显示并选中可手动复制的完整文案", async () => {
  const demo = copyRegistration({}, async () => { throw Error("NotAllowedError"); });
  await demo.click();
  assert.deepEqual(demo.feedback.mock.calls.at(-1).arguments, ["manual"]);
});
