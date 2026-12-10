import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);

// Render the actual page and display helpers, while replacing auth and database
// boundaries. These tests must never connect to the configured database.
function loadModule(filename, overrides = {}) {
  const compiled = ts.transpileModule(
    readFileSync(new URL(`../${filename}`, import.meta.url), "utf8"),
    {
      compilerOptions: {
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  ).outputText;
  const loadedModule = { exports: {} };
  const localRequire = (name) => {
    if (Object.hasOwn(overrides, name)) return overrides[name];
    if (name === "next/link") return { default: ({ prefetch: _prefetch, ...props }) => createElement("a", props) };
    if (name === "./sign-out-button") return { SignOutButton: () => createElement("button", null, "退出登录") };
    if (name === "./account-membership-panel.module.css") return { default: new Proxy({}, { get: (_, key) => key }) };
    if (name === "./account-membership-panel") return loadModule("app/account/account-membership-panel.tsx", overrides);
    if (name === "./account-home-membership.module.css" || name === "./account-home.module.css") return { default: new Proxy({}, { get: (_, key) => key }) };
    if (name === "./account-home-membership") return loadModule("app/account/account-home-membership.tsx", overrides);
    if (name === "./account-follow-updates") return { AccountFollowUpdates: () => createElement("section", null, "我关注的更新") };
    if (name === "./account-site-updates") return { AccountUpdatesPanel: () => createElement("section", null, "网站动态") };
    if (name === "@/lib/article-vip-invitation") return { vipApplyPath: partner => partner ? `/vip/apply?partner=${partner}` : "/vip/apply" };
    if (name.startsWith("./account-profile-")) {
      if (name.endsWith(".module.css")) return { default: new Proxy({}, { get: (_, key) => key }) };
      if (name === "./account-profile-learning") return { AccountProfileLearning: () => createElement("section", null, "继续学习") };
      return loadModule(`app/account/${name.slice(2)}.tsx`, overrides);
    }
    if (["@/lib/vip/display", "@/lib/vip/status", "@/lib/auth/admin-roles"].includes(name)) {
      return loadModule(`${name.slice(2)}.ts`, overrides);
    }
    if (name.startsWith("@/")) throw new Error(`Unexpected project import: ${name}`);
    return require(name);
  };
  new Function("require", "module", "exports", compiled)(
    localRequire,
    loadedModule,
    loadedModule.exports,
  );
  return loadedModule.exports;
}

function loadAccountShell() {
  return loadModule("app/account/account-section-shell.tsx", {
    "./account-site-updates": { AccountUpdatesPanel: () => createElement("section", null, "网站动态") },
    "./account-model": loadModule("app/account/account-model.ts"),
    "./account-dashboard.module.css": { default: new Proxy({}, { get: (_, key) => key }) },
    "./sign-out-button": { SignOutButton: () => createElement("button", null, "退出登录") },
  });
}

function loadAccount({ role = "USER", tier = "MEMBER", deny = false, application = null, wechatId = null, wechatCity = null } = {}) {
  const calls = [];
  const { default: AccountPage } = loadModule("app/account/page.tsx", {
    "@/app/account/sign-out-button": {
      SignOutButton: () => createElement("button", null, "退出登录"),
    },
    "@/app/account/vip/wechat-id-form": {
      WechatIdForm: () => createElement("form", { "aria-label": "微信信息" }),
    },
    "./reading-space.module.css": { default: new Proxy({}, { get: (_, key) => key }) },
    "./account-dashboard": loadModule("app/account/account-dashboard.tsx", {
      "./account-section-shell": loadAccountShell(),
      "./account-dashboard.module.css": { default: new Proxy({}, { get: (_, key) => key }) },
      "./reading-space": { ReadingSpace: () => createElement("section", null, "学习概览") },
    }),
    "./account-model": loadModule("app/account/account-model.ts"),
    "./account-dashboard-data": { getAccountDashboardCatalog: () => ({ catalog: [], articleIndex: [], categories: [] }) },
    "@/lib/account-reading-server": { getReadingCatalog: () => [] },
    "@/lib/articles": { getAllArticles: () => [], getArticleRoute: () => "/articles" },
    "@/lib/identity/current-user": {
      async requireWiseUser() {
        calls.push("authorize");
        if (deny) throw new Error("LOGIN_REQUIRED");
        return {
          id: "account-entry-test",
          wiseUserId: "YTEST",
          name: "Account entry test",
          email: "account-entry@example.test",
          createdAt: new Date("2026-11-16T04:00:00Z"),
          image: null,
          role,
          membershipTier: tier,
          partnerAccounts: application ? [application] : [],
          wechatId,
          wechatCity,
          entitlements: tier === "MEMBER" ? [] : [{ key: "vip_group", startsAt: new Date(0), expiresAt: null }, ...(tier === "VIP_PLUS" ? [{ key: "vip_plus", startsAt: new Date(0), expiresAt: null }] : [])],
        };
      },
    },
    "@/lib/prisma": {
      isDatabaseConfigured() {
        calls.push("database-config");
        assert.equal(calls[0], "authorize");
        return false;
      },
      getPrisma() {
        throw new Error("Database access is forbidden in this test");
      },
    },
  });
  return { AccountPage, calls };
}

for (const tier of ["MEMBER", "VIP", "VIP_PLUS"]) {
  test(`account ADMIN ${tier} has one admin entry in account navigation`, async () => {
    const { AccountPage, calls } = loadAccount({ role: "ADMIN", tier });
    const html = renderToStaticMarkup(await AccountPage());
    const adminLinks = html.match(/<a\b[^>]*href="\/admin"[^>]*>[\s\S]*?<\/a>/g);
    assert.equal(adminLinks?.length, 1, "do not retain a duplicate footer entry");
    assert.match(adminLinks[0], /管理后台/);
    const navigation = html.match(/<nav\b[^>]*aria-label="账户管理"[^>]*>[\s\S]*?<\/nav>/)?.[0];
    assert.ok(navigation?.includes('href="/admin"'));
    assert.deepEqual(calls, ["authorize"]);
  });

  test(`account non-admin ${tier} has no admin entry`, async () => {
    const { AccountPage, calls } = loadAccount({ tier });
    const html = renderToStaticMarkup(await AccountPage());
    assert.doesNotMatch(html, /href="\/admin(?:\/|"|\?)/);
    assert.doesNotMatch(html, /管理后台/);
    assert.match(html, /href="\/account\/vip"/);
    assert.match(html, /href="\/account\/settings"/);
    assert.deepEqual(calls, ["authorize"]);
  });
}

test("account stops before rendering or data access when login is required", async () => {
  const { AccountPage, calls } = loadAccount({ deny: true });
  await assert.rejects(AccountPage(), /LOGIN_REQUIRED/);
  assert.deepEqual(calls, ["authorize"]);
});

test("account sections share a single active directory link and keep preview destinations local", () => {
  const { AccountSectionShell } = loadAccountShell();
  const person = { name: "用户", email: null, wiseUserId: "YTEST", role: "ADMIN", membershipTier: "MEMBER" };
  for (const active of ["invitations", "vip", "settings"]) {
    const html = renderToStaticMarkup(createElement(AccountSectionShell, { person, active, narrow: true }, "内容"));
    const selected = html.match(/<a\b[^>]*aria-current="page"[^>]*>/g);
    assert.equal(selected?.length, 1);
    assert.ok(selected[0].includes(`href="/account/${active}"`));
    assert.match(html, /narrowContent/);
    assert.match(html, /<summary aria-controls="account-directory-links"/);
  }
  const preview = renderToStaticMarkup(createElement(AccountSectionShell, { person, active: "invitations", preview: true }, "内容"));
  const primary = preview.match(/<nav\b[^>]*aria-label="个人中心"[^>]*>[\s\S]*?<\/nav>/)?.[0];
  assert.equal(primary?.match(/href="/g)?.length, 5);
  assert.match(primary, /href="\/dev\/preview\/account\/vip"/);
  assert.match(preview, /href="\/dev\/preview\/account\/invitations"/);
  assert.match(preview, /href="\/dev\/preview\/account\?tab=progress"/);
  assert.doesNotMatch(preview, /href="\/(account|admin)\b|退出登录/);
});

test("personal home displays full account details before reading, followed updates and member tasks", async () => {
  const { AccountPage } = loadAccount();
  const profile = renderToStaticMarkup(await AccountPage());
  assert.match(profile, /<h1>个人中心<\/h1>/);
  assert.match(profile, /aria-current="page"/);
  assert.match(profile, /account-entry@example\.test/);
  assert.match(profile, /2026年11月16日/);
  assert.match(profile, /href="\/account\/settings#account-password"/);
  assert.match(profile, /href="\/account\/invitations"/);
  assert.match(profile, /暂无待处理事项/);
  assert.match(profile, /退出登录/);
  assert.match(profile, /网站动态/);
  assert.match(profile, /account-entry@example\.test[\s\S]+2026年11月16日[\s\S]+继续学习[\s\S]+我关注的更新[\s\S]+会员待办[\s\S]+网站动态/);
  const progress = renderToStaticMarkup(await AccountPage({ searchParams: Promise.resolve({ tab: "progress" }) }));
  assert.match(progress, /<h1>学习进度<\/h1>/);
  assert.doesNotMatch(progress, /account-entry@example\.test/);
  assert.doesNotMatch(progress, /网站动态/);
});

test("member home uses the applicant's review note and retains its partner-specific action", async () => {
  const { AccountPage } = loadAccount({
    application: { status: "NEEDS_REVIEW", partner: { slug: "bbae", name: "BBAE" }, reviewNote: "请补充开户日期" },
  });
  const html = renderToStaticMarkup(await AccountPage());
  assert.match(html, /BBAE 需要补充资料/);
  assert.match(html, /请补充开户日期/);
  assert.match(html, /href="\/vip\/apply\?partner=bbae#application"/);
});

test("active members see their contact task only when information is incomplete", async () => {
  const empty = await loadAccount({ tier: "VIP" }).AccountPage();
  assert.match(renderToStaticMarkup(empty), /href="#membership-contact"[\s\S]+id="membership-contact"/);
  const complete = await loadAccount({ tier: "VIP_PLUS", wechatId: "example", wechatCity: "上海" }).AccountPage();
  const html = renderToStaticMarkup(complete);
  assert.match(html, /暂无待处理事项/);
  assert.match(html, /修改会员联系信息/);
});
