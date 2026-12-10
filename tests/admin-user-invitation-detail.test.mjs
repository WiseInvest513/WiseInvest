import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const linkedInvitation = {
  createdAt: new Date("2026-10-17T16:05:06.000Z"),
  inviter: { id: "inviter-user-id", wiseUserId: "YINVITERSAMPLE", name: "邀请者样例" },
};

function setup({ role = "ADMIN", deny = false, receivedInvitation = linkedInvitation, preview = false } = {}) {
  const calls = [];
  const load = createTsLoader({
    "next/link": ({ href, className, children }) => createElement("a", { href, className }, children),
    "next/navigation": { notFound: () => { throw new Error("USER_NOT_FOUND"); } },
    "@/app/admin/admin-shell": { AdminShell: ({ children }) => createElement("main", null, children) },
    "@/app/admin/users/[id]/membership-form": { MembershipForm: () => null },
    "@/app/admin/vip/copy-button": { CopyButton: () => null },
    "@/lib/identity/current-user": {
      async requireAdminStaffUser() {
        calls.push("authorize");
        if (deny) throw new Error("ADMIN_STAFF_REQUIRED");
        return { id: preview ? "dev_mock_user" : "admin-sample-id", role };
      },
    },
    "@/lib/prisma": {
      getPrisma() {
        assert.equal(preview, false, "preview does not read the configured database");
        assert.equal(calls[0], "authorize");
        return { user: { findUnique: async (query) => {
          calls.push(query);
          return {
            id: "user-1", wiseUserId: "YNEWUSERSAMPLE", email: "new@example.test", name: "新用户样例",
            membershipTier: "MEMBER", receivedInvitation, partnerAccounts: [], entitlements: [], targetAuditLogs: [],
          };
        } } };
      },
    },
  });
  const { default: Page } = load("app/admin/users/[id]/page.tsx");
  return {
    calls,
    render: async (id = "user-1") => renderToStaticMarkup(await Page({ params: Promise.resolve({ id }) })),
  };
}

test("admin user detail reads and renders the actual inviter and referral timestamp", async () => {
  const { render, calls } = setup();
  const html = await render();
  assert.deepEqual(calls[1].select.receivedInvitation, {
    select: { createdAt: true, inviter: { select: { id: true, wiseUserId: true, name: true } } },
  });
  assert.match(html, /邀请人（上级）[\s\S]*href="\/admin\/users\/inviter-user-id"[\s\S]*邀请者样例[\s\S]*YINVITERSAMPLE/);
  assert.match(html, /归因时间（北京时间）[\s\S]*<time dateTime="2026-10-17T16:05:06.000Z">2026-10-18 00:05:06<\/time>/i);
});

test("old accounts without a stored inviter show a neutral missing-record state", async () => {
  const { render } = setup({ receivedInvitation: null });
  const html = await render();
  assert.match(html, /暂无邀请记录/);
  assert.doesNotMatch(html, /归因时间（北京时间）|自然注册/);
});

test("assistants do not read or display invitation relations and denied actors never query", async () => {
  const { render, calls } = setup({ role: "ADMIN_ASSISTANT" });
  assert.doesNotMatch(await render(), /邀请归因|YINVITERSAMPLE|归因时间/);
  assert.equal(Object.hasOwn(calls[1].select, "receivedInvitation"), false);
  const blocked = setup({ deny: true });
  await assert.rejects(blocked.render(), /ADMIN_STAFF_REQUIRED/);
  assert.deepEqual(blocked.calls, ["authorize"]);
});

test("preview illustrates a linked inviter using local fixture accounts", async () => {
  const { render, calls } = setup({ preview: true });
  assert.match(await render("dev_plain_member_user"), /href="\/admin\/users\/dev_member_user"[\s\S]*YVIPMEMBER/);
  assert.match(await render("dev_member_user"), /暂无邀请记录/);
  assert.deepEqual(calls, ["authorize", "authorize"]);
});
