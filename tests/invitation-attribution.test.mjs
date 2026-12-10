import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
function load(path, overrides) {
  const mod = { exports: {} };
  const { outputText } = ts.transpileModule(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  new Function("require", "module", "exports", outputText)(
    (name) => Object.hasOwn(overrides, name) ? overrides[name] : require(name), mod, mod.exports,
  );
  return mod.exports;
}

const FIRST = "ABCDEF";
const SECOND = "QWERTY";
function harness() {
  const clicks = new Map();
  const users = new Map();
  const relations = [];
  const cookieJar = new Map();
  let txs = 0;
  const db = {
    user: {
      async findUnique({ where }) {
        return [...users.values()].find(user => where.wiseUserId ? user.wiseUserId === where.wiseUserId : user.email === where.email);
      },
      async create({ data }) {
        const user = { id: "u" + (users.size + 1), ...data };
        users.set(user.id, user);
        return user;
      },
      async update({ where, data }) { return Object.assign(users.get(where.id), data); },
    },
    account: { async upsert() {} }, auditLog: { async create() {} },
    invitationCode: {
      async findUnique({ where }) {
        const userId = new Map([[FIRST, "sponsor"], [SECOND, "other"]]).get(where.code);
        return userId ? { userId } : null;
      },
    },
    invitationClick: {
      async createMany({ data, skipDuplicates }) {
        assert.equal(skipDuplicates, true);
        if (!clicks.has(data.id)) clicks.set(data.id, { ...data, createdAt: new Date() });
      },
      async findUnique({ where }) { return clicks.get(where.id); },
    },
    invitation: { async createMany({ data, skipDuplicates }) {
      assert.equal(skipDuplicates, true);
      if (!relations.some(row => row.clickId === data.clickId || row.invitedUserId === data.invitedUserId)) relations.push(data);
    } },
    async $transaction(fn) {
      txs++;
      const previous = new Map(users);
      try { return await fn(db); } catch (e) {
        users.clear(); for (const [k,v] of previous) users.set(k,v);
        throw e;
      }
    },
  };
  users.set("sponsor", { id: "sponsor", wiseUserId: "YFIRST23456789", email: "first@example.org", emailVerified: new Date() });
  users.set("other", { id: "other", wiseUserId: "YOTHER23456789", email: "other@example.org", emailVerified: new Date() });
  const cookieModule = { cookies: async () => cookieJar, headers: async () => new Headers({host:"localhost:3002"}) };
  const attribution = load("lib/invitations/attribution.ts", {"next/headers": cookieModule});
  const acquisition = load("lib/auth/acquisition-source.ts", {});
  const links = load("lib/invitations/links.ts", { "@/lib/auth/acquisition-source": acquisition });
  const destinations = load("app/login/login-destination.ts", {});
  const paths = load("lib/invitations/registration-path.ts", { "@/app/login/login-destination": destinations });
  const mocks = {
    "@/app/login/login-destination":destinations,
    "@/lib/invitations/registration-path":paths,
    "@/lib/invitations/links":links,
    "@/lib/prisma": { getPrisma: () => db, isDatabaseConfigured: () => true },
    "@/lib/auth/acquisition-source": acquisition,
    "@/lib/identity/user-id": { generateWiseUserId: () => "YNEW", isInitialAdminEmail: () => false },
    "@/lib/invitations/attribution": attribution,
    "@/lib/auth/password": { hashPassword: async () => "hash" },
    "next/headers": cookieModule,
  };
  const usersApi = load("lib/identity/users.ts", mocks);
  const adapter = load("lib/auth/wise-prisma-adapter.ts", { ...mocks, "@auth/prisma-adapter": { PrismaAdapter: () => ({}) } }).WisePrismaAdapter(db);
  async function accept(code = FIRST, prior = null, now = Math.floor(Date.now()/1000), ticket = attribution.issueInvitationTicket(code, now)) {
    const visitor = attribution.verifyInvitationTicket(code, ticket, now);
    const visit = await attribution.recordInvitationVisit(db, code, visitor, prior, now);
    return visit.cookie ?? null;
  }
  function setCookie(value) { cookieJar.set(attribution.INVITATION_COOKIE, { value }); }
  return { db, users, clicks, relations, attribution, links, usersApi, adapter, accept, setCookie, mocks, txs: () => txs };
}

test("same-day retries deduplicate, later inviters count clicks without replacing first-touch, day boundary is Shanghai", async () => {
  const h = harness();
  const t = Date.parse("2026-12-10T15:59:00Z") / 1000;
  const ticket = h.attribution.issueInvitationTicket(FIRST,t);
  const firstCookie = await h.accept(FIRST,null,t,ticket);
  assert.equal(await h.accept(FIRST,null,t,ticket),firstCookie);
  const first = h.attribution.readInvitationTouch(firstCookie,t);
  assert.equal(await h.accept(FIRST,first,t),firstCookie);
  assert.equal(h.clicks.size,1);
  const second = h.attribution.readInvitationTouch(await h.accept(SECOND,first,t), t);
  assert.equal(second.firstCode,FIRST);
  assert.equal(second.clickId,first.clickId);
  assert.equal(second.issuedAt,first.issuedAt);
  assert.equal(h.attribution.visitAlreadyConfirmed(second,SECOND,t),true);
  assert.equal(h.attribution.visitAlreadyConfirmed(second,FIRST,t),false);
  assert.equal(h.clicks.size,2);
  const tomorrow = h.attribution.readInvitationTouch(await h.accept(FIRST,first,t+61),t+61);
  assert.equal(tomorrow.issuedAt,t); assert.equal(tomorrow.clickId,first.clickId);
  assert.equal(h.attribution.visitAlreadyConfirmed(first,FIRST,t+61),false);
  assert.equal(h.attribution.visitAlreadyConfirmed(tomorrow,FIRST,t+61),true);
  assert.equal(h.clicks.size,3);
  assert.equal(h.clicks.get(first.clickId).inviterId,"sponsor");
  assert.equal(await h.accept("YUNKNOWN",null,t),null);
  assert.equal(h.clicks.size,3);
});

test("landing challenge and signed registration cookie are separately scoped, untamperable, and expire", async () => {
  const h = harness(), t = Math.floor(Date.now()/1000);
  const ticket = h.attribution.issueInvitationTicket(FIRST,t);
  assert.equal(h.attribution.verifyInvitationTicket(SECOND,ticket,t),null);
  assert.equal(h.attribution.verifyInvitationTicket(FIRST,ticket,t-1),null);
  assert.equal(h.attribution.verifyInvitationTicket(FIRST,ticket,t+600),null);
  assert.equal(h.attribution.readInvitationTouch(ticket,t),null);
  const cookie = await h.accept(FIRST,null,t,ticket);
  assert.equal(h.attribution.readInvitationTouch(cookie,t).clickId,[...h.clicks.keys()][0]);
  assert.equal(h.attribution.readInvitationTouch(cookie,t+h.attribution.INVITATION_WINDOW_SECONDS),null);
  assert.equal(h.attribution.readInvitationTouch(cookie.replace(/^./,"z"),t),null);
  assert.equal(h.attribution.readInvitationTouch(cookie+".junk",t),null);
  assert.equal(h.attribution.readInvitationTouch(cookie.slice(0,-1)+(cookie.endsWith("A")?"B":"A"),t),null);
  assert.equal(h.attribution.verifyInvitationTicket(FIRST,cookie,t),null);
});

for (const method of ["email-password","email-otp","oauth"]) {
  test(`${method} creates the first invited account transactionally, independent of prior marketing source and replay`, async () => {
    const h = harness();
    const make = async email => {
      if(method==="oauth") return h.adapter.createUser({email,emailVerified:new Date(),name:"Wise"});
      if(method==="email-otp") return h.usersApi.findOrCreateEmailUser(email,{acquisitionSite:"etf",acquisitionContent:"/learn"});
      return h.usersApi.registerEmailPasswordUser(email,"Password123",{acquisitionSource:"wx"});
    };
    h.setCookie(await h.accept());
    const user = await make("new@example.org");
    assert.equal(h.txs(),1);
    assert.deepEqual(h.relations.map(r=>[r.inviterId,r.invitedUserId]),[["sponsor",user.id]]);
    if(method==="email-password") assert.equal(user.acquisitionSource,"wx");
    if(method==="email-otp") assert.equal(user.acquisitionSite,"etf");
    await make("second@example.org");
    assert.equal(h.relations.length,1);
  });
}

test("existing email sign-in/password setup cannot bind even the inviter to their own link", async () => {
  const h = harness();
  h.setCookie(await h.accept());
  await h.usersApi.findOrCreateEmailUser("first@example.org");
  await h.usersApi.registerEmailPasswordUser("other@example.org","Password123");
  assert.equal(h.txs(),0); assert.deepEqual(h.relations,[]);
  // A forged/missing cookie cannot add a DB transaction to an ordinary registration.
  h.setCookie("invalid");
  await h.usersApi.registerEmailPasswordUser("fresh@example.org","Password123");
  assert.equal(h.txs(),0); assert.deepEqual(h.relations,[]);
});

test("unknown, stale, and self clicks do not stop account creation or create an invitation; errors roll back", async () => {
  for(const reason of ["missing","stale","self","error"]) {
    const h=harness();h.setCookie(await h.accept());
    const click=[...h.clicks.values()][0];
    if(reason==="missing") h.clicks.clear();
    if(reason==="stale") click.createdAt=new Date(0);
    if(reason==="self") click.inviterId="u3";
    if(reason==="error") h.db.invitation.createMany=async()=>{throw new Error("write failed")};
    const creating=h.usersApi.findOrCreateEmailUser("new@example.org");
    if(reason==="error") { await assert.rejects(creating,/write failed/);assert.equal(h.users.size,2); }
    else { await creating;assert.equal(h.users.size,3); }
    assert.equal(h.relations.length,0);
  }
});

function registrationHarness() {
  const h = harness();
  let session = null;
  const { POST } = load("app/register/invitation/confirm/route.ts", {
    ...h.mocks, "@/auth": { auth: async () => session },
    "@/lib/article-request-origin": load("lib/article-request-origin.ts", {}),
  });
  const nav = { redirect(path) { throw new Error("redirect:" + path); } };
  const form = load("app/register/invitation/visit-form.tsx", {});
  const gate = load("app/register/invitation/gate.tsx", {
    ...h.mocks, "next/navigation": nav, "next/link": { default: "a" }, "./visit-form": form,
  }).RegisterInvitationGate;
  const origin = "http://localhost:3002";
  const { NextRequest } = require("next/server");
  function confirm(code, { headers = {}, ticket = h.attribution.issueInvitationTicket(code), query = "" } = {}) {
    return POST(new NextRequest(origin + "/register/invitation/confirm", {
      method: "POST", headers: { origin, "content-type": "application/x-www-form-urlencoded", ...headers },
      body: new URLSearchParams({ code, ticket, query }).toString(),
    }));
  }
  const render = async query => renderToStaticMarkup(await gate({ query, children: "original OAuth and email buttons" }));
  return { ...h, confirm, render, origin, nav, login: () => { session = { user: { id: "sponsor" } }; } };
}

test("public link and manual entry use a six-letter code, without disclosing the account's Wise ID", async () => {
  const h = registrationHarness();
  const { normalizeInvitationCode: normalize, buildPersonalInvitationUrl: share } = h.links;
  assert.equal(normalize(" abcDef "), FIRST);
  for (const value of [undefined, [], "ABC12E", "ABCDE", "ABCDEFG", "KBCDEF", "ABCßE", "YFIRST23456789"]) {
    assert.equal(normalize(value), null);
  }
  assert.equal(share(FIRST, "https://other.example"), "https://www.wise-invest.org/register?ref=ABCDEF");
  assert.equal(share(FIRST, h.origin), h.origin + "/register?ref=ABCDEF");
  assert.throws(() => share("YFIRST23456789"));
  const entry = load("app/i/page.tsx", { ...h.mocks, "next/navigation": h.nav, "next/link": { default:"a" } }).default;
  const fresh = renderToStaticMarkup(await entry({searchParams:Promise.resolve({})}));
  assert.match(fresh, /name="code"/);assert.match(fresh, /maxLength="6"/i);
  await assert.rejects(entry({searchParams:Promise.resolve({code:"  abcdef "})}), {message:"redirect:/register?ref=ABCDEF"});
  const invalid = renderToStaticMarkup(await entry({searchParams:Promise.resolve({code:"YFIRST23456789"})}));
  assert.match(invalid,/邀请码无效/);
});

test("invited signup cannot expose OAuth or email actions ahead of cookie readback; normal registration is immediate", async () => {
  const h = registrationHarness();
  assert.match(await h.render({}), /original OAuth and email buttons/);
  const callbackUrl = "/articles/crypto/buy-bitcoin?series=btc&stage=2#h-2";
  const query = { ref: FIRST, callbackUrl, utm_source: "tg" };
  const first = await h.render(query);
  assert.match(first, /action="\/register\/invitation\/confirm"/);
  assert.doesNotMatch(first, /original OAuth/);
  const ticket = first.match(/name="ticket" value="([^"]+)"/)[1];
  const ok = await h.confirm(FIRST, {ticket, query:new URLSearchParams(query).toString()});
  assert.equal(ok.status,303);
  assert.match(ok.headers.get("set-cookie"), /HttpOnly/);
  const after = new URL(ok.headers.get("location"));
  assert.equal(after.pathname,"/register");
  assert.equal(after.searchParams.get("callbackUrl"),callbackUrl);
  assert.equal(after.searchParams.get("utm_source"),"tg");
  const readback = Object.fromEntries(after.searchParams);
  assert.equal(readback.inviteCheck,"readback");
  const blocked = await h.render(readback);
  assert.match(blocked,/未保存邀请凭据/);
  assert.doesNotMatch(blocked,/\/invitation\/confirm|original OAuth/);
  const cookie = ok.headers.get("set-cookie").match(/^wi_invitation=([^;]+)/)[1];
  h.setCookie(cookie);
  await assert.rejects(h.render(readback), e => {
    const location = new URL(e.message.slice("redirect:".length),h.origin);
    return location.searchParams.get("callbackUrl") === callbackUrl && !location.searchParams.has("inviteCheck");
  });
  const ready = await h.render(query);
  assert.match(ready,/ABCDEF 已生效/);assert.match(ready,/original OAuth/);
  const second=await h.confirm(SECOND,{headers:{cookie:"wi_invitation="+cookie}});
  h.setCookie(second.headers.get("set-cookie").match(/^wi_invitation=([^;]+)/)[1]);
  assert.match(await h.render({ref:SECOND}),/已保留首次生效的好友邀请码 ABCDEF/);
  const created=await h.usersApi.registerEmailPasswordUser("invited@example.org","Password123");
  assert.equal(h.relations[0].inviterId,"sponsor");assert.equal(h.relations[0].invitedUserId,created.id);
});

test("unknown or expired codes give an explicit warning and a clean regular registration path", async () => {
  const h = registrationHarness();
  const result=await h.confirm("UNUSED",{query:"callbackUrl=%2F%2Fevil.example&ref=UNUSED"});
  const dest=new URL(result.headers.get("location"));
  assert.equal(dest.origin,h.origin);assert.equal(dest.searchParams.get("callbackUrl"),"/account");
  assert.equal(dest.searchParams.get("inviteCheck"),"invalid");
  assert.equal(result.headers.get("set-cookie"),null);
  const notice=await h.render(Object.fromEntries(dest.searchParams));
  assert.match(notice,/邀请码无效/);assert.match(notice,/继续注册 Wise ID/);assert.doesNotMatch(notice,/已生效|original OAuth/);
  const expired=await h.confirm(FIRST,{ticket:h.attribution.issueInvitationTicket(FIRST,0)});
  assert.equal(new URL(expired.headers.get("location")).searchParams.get("inviteCheck"),"expired");
  assert.equal(h.clicks.size,0);
  assert.match(await h.render({ref:["ABCDEF","BAD"]}),/邀请码无效/);
  await assert.rejects(h.render({ref:"abcdef"}),{message:"redirect:/register?ref=ABCDEF"});
});

test("confirmation skips previews, existing accounts and unsigned foreign requests; callback stays on the main site", async () => {
  const h = registrationHarness();
  assert.equal((await h.confirm(FIRST,{headers:{origin:"https://other.example"}})).status,403);
  assert.equal((await h.confirm(FIRST,{headers:{"sec-fetch-site":"cross-site"}})).status,403);
  for (const headers of [{purpose:"prefetch"},{"sec-purpose":"prefetch;prerender"},{"next-router-prefetch":"1"},{"user-agent":"Googlebot/2.1"},{"sec-fetch-dest":"iframe"}]) {
    assert.equal((await h.confirm(FIRST,{headers})).headers.get("set-cookie"), null);
  }
  await h.confirm(FIRST,{ticket:h.attribution.issueInvitationTicket(SECOND)});
  h.login();
  for (const callbackUrl of ["//outside.example", "/\\outside.example"]) {
    const res = await h.confirm(FIRST, {query:new URLSearchParams({callbackUrl}).toString()});
    assert.equal(res.headers.get("location"),h.origin+"/account");
  }
  assert.equal(h.clicks.size,0);
});
