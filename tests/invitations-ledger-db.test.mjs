import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import ts from "typescript";

const connectionString = process.env.INVITATION_TEST_DATABASE_URL;
const project = new URL("../", import.meta.url);

function loadSource(path, dependencies = {}) {
  const compiled = ts.transpileModule(readFileSync(new URL(path, project), "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const module = { exports: {} };
  new Function("require", "module", "exports", compiled.outputText)((name) => {
    if (!Object.hasOwn(dependencies, name)) throw Error(`Unexpected dependency: ${name}`);
    return dependencies[name];
  }, module, module.exports);
  return module.exports;
}

const links = loadSource("lib/invitations/links.ts", { "@/lib/auth/acquisition-source": { SHARE_SITE_ORIGIN: "http://localhost" } });
const codes = loadSource("lib/invitations/codes.ts", { "./links": links, "node:crypto": { randomInt } });

test("public codes accept only six ASCII letters, normalize case, and surface database errors", async () => {
  assert.equal(codes.normalizeInvitationCode("  bNcDeF  "), "BNCDEF");
  for (const value of [null, 123456, "ABCDE", "ABCDEFG", "ABCDE9", "A-BCDE", "ſABCDE", "ＡＢＣＤＥＦ"]) {
    assert.equal(codes.normalizeInvitationCode(value), null);
  }
  const failure = new Error("connection interrupted");
  let attempted = 0;
  const offline = { invitationCode: {
    findUnique: async () => null,
    createMany: async () => { attempted++; throw failure; },
  } };
  await assert.rejects(codes.getOrCreateInvitationCode(offline, "reader"), (error) => error === failure);
  assert.equal(attempted, 1);
});

const constants = loadSource("lib/invitations/constants.ts");
const ledger = loadSource("lib/invitations/ledger.ts", { "./constants": constants });
const monthly = loadSource("lib/invitations/monthly.ts", {
  "@/lib/identity/registration-stats": loadSource("lib/identity/registration-stats.ts"),
});
const membership = loadSource("lib/vip/membership.ts");
const roles = loadSource("lib/auth/admin-roles.ts");

// Never read the app's DATABASE_URL. Supply a disposable local Postgres database
// named invitation_test_*; each run migrates and removes only its own new schema.
test("invitation rewards and manual withdrawals on PostgreSQL", { skip: !connectionString }, async (t) => {
  const url = new URL(connectionString);
  assert.match(url.pathname, /^\/invitation_test_[a-z\d_]+$/);
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname));
  for (const key of url.searchParams.keys()) assert.equal(key, "host");
  const hostOverride = url.searchParams.get("host");
  if (hostOverride) assert.match(hostOverride, /^\/(?:private\/)?tmp\//);
  const schema = `invite_${randomUUID().replaceAll("-", "")}`;
  const bootstrap = new pg.Client({ connectionString });
  await bootstrap.connect();
  await bootstrap.query(`CREATE SCHEMA "${schema}"`);
  const poolConfig = { connectionString, options: `-c search_path=${schema}` };
  const pool = new pg.Pool(poolConfig);
  const db = new PrismaClient({ adapter: new PrismaPg(poolConfig, { schema }) });
  const originalCurrency = process.env.INVITATION_REWARD_CURRENCY;
  t.after(async () => {
    if (originalCurrency === undefined) delete process.env.INVITATION_REWARD_CURRENCY;
    else process.env.INVITATION_REWARD_CURRENCY = originalCurrency;
    await db.$disconnect();
    await pool.end();
    await bootstrap.query(`DROP SCHEMA "${schema}" CASCADE`);
    await bootstrap.end();
  });
  for (const name of readdirSync(new URL("prisma/migrations/", project)).sort()) {
    if (!/^\d{14}_/.test(name)) continue;
    await pool.query(readFileSync(new URL(`prisma/migrations/${name}/migration.sql`, project), "utf8"));
  }
  async function user(role = "USER") {
    return db.user.create({ data: { wiseUserId: randomUUID(), role } });
  }
  const admin = await user("ADMIN");
  const assistant = await user("ADMIN_ASSISTANT");
  const inviter = await user();
  async function invite(owner = inviter) {
    const member = await user();
    const click = await db.invitationClick.create({ data: { inviterId: owner.id } });
    await db.invitation.create({ data: { invitedUserId: member.id, inviterId: owner.id, clickId: click.id } });
    return member;
  }
  function route(path, actor = admin, preview = false) {
    const dependencies = {
      "next/server": { NextResponse: { json: (body, options) => ({ ...body, status: options?.status ?? 200 }) } },
      "@/auth": { auth: async () => actor ? { user: actor } : null },
      "@/lib/auth/admin-roles": roles,
      "@/lib/identity/dev-preview": { WISE_DEV_PREVIEW_COOKIE: "preview", isDevPreviewAdminCookieValue: () => preview },
      "@/lib/prisma": { getPrisma: () => db, isDatabaseConfigured: () => true },
      "@/lib/vip/api-guards": { checkAdminMutationLimit: async () => null },
      "@/lib/vip/membership": membership,
      "@/lib/invitations/ledger": ledger,
    };
    const { PATCH } = loadSource(path, dependencies);
    return (id, body) => PATCH({ cookies: { get: () => null }, json: async () => body }, { params: Promise.resolve({ id }) });
  }
  const tierPath = "app/api/admin/users/[id]/membership/route.ts";
  const partnerPath = "app/api/admin/partner-accounts/[id]/route.ts";
  const changeTier = route(tierPath);
  const review = route(partnerPath);
  const issue = async (referrer = inviter) => {
    const member = await invite(referrer);
    await changeTier(member.id, { membershipTier: "VIP" });
    return member;
  };
  async function binding(member, eligible = true, enabled = true) {
    const partner = await db.partner.create({
      data: { slug: randomUUID(), name: randomUUID(), type: "EXCHANGE", vipEligible: eligible, enabled },
    });
    return db.partnerAccount.create({
      data: { userId: member.id, externalIdentifier: randomUUID(), partnerId: partner.id },
    });
  }
  const request = (owner, key, currency, contact = process.env.INVITATION_PAYOUT_CONTACT) =>
    ledger.requestInvitationWithdrawal(db, { userId: owner.id, requestKey: key, currency, contact });
  const decide = (id, decision, note, reviewer = admin) => ledger.reviewInvitationWithdrawal(db, { id, adminUserId: reviewer.id, decision, note });
  const reward = (member) => db.invitationReward.findUnique({ where: { invitedUserId: member.id } });
  delete process.env.INVITATION_REWARD_CURRENCY;

  await t.test("existing accounts receive one stable code despite concurrent requests and collisions", async () => {
    const first = await user();
    const responses = await Promise.all(Array.from({ length: 12 }, () => codes.getOrCreateInvitationCode(db, first.id)));
    const [code] = responses;
    assert.match(code, /^[A-Z]{6}$/);
    assert.deepEqual([...new Set(responses)], [code]);
    assert.equal(await codes.getOrCreateInvitationCode(db, first.id), code);
    assert.deepEqual(await db.invitationCode.findUnique({
      where: { code: codes.normalizeInvitationCode(code.toLowerCase()) }, select: { userId: true },
    }), { userId: first.id });
    assert.equal((await db.user.findUnique({ where: { id: first.id } })).wiseUserId, first.wiseUserId);

    const other = await user();
    const replacement = code === "ZZZZZZ" ? "YYYYYY" : "ZZZZZZ";
    const letterSequence = [...code, ...replacement];
    const forcedCollision = loadSource("lib/invitations/codes.ts", {
      "./links": links,
      "node:crypto": { randomInt: () => letterSequence.shift().charCodeAt(0) - 65 },
    });
    assert.equal(await forcedCollision.getOrCreateInvitationCode(db, other.id), replacement);
    assert.equal(letterSequence.length, 0);
    assert.equal(await db.invitationCode.count(), 2);
    const unused = await user();
    for (const invalid of ["abcDEF", "A12345", "ABC", "ＡＢＣＤＥＦ"]) {
      await assert.rejects(db.invitationCode.create({ data: { userId: unused.id, code: invalid } }));
    }
    await assert.rejects(db.invitationCode.create({ data: { userId: unused.id, code } }), { code: "P2002" });
    await assert.rejects(codes.getOrCreateInvitationCode(db, randomUUID()), { code: "P2003" });
  });

  await t.test("click ownership, self-invites and one-to-one registration are database invariants", async () => {
    const other = await user();
    const click = await db.invitationClick.create({ data: { inviterId: inviter.id } });
    await assert.rejects(db.invitation.create({ data: { invitedUserId: inviter.id, inviterId: inviter.id, clickId: click.id } }));
    await assert.rejects(db.invitation.create({ data: { invitedUserId: other.id, inviterId: admin.id, clickId: click.id } }));
    await db.invitation.create({ data: { invitedUserId: other.id, inviterId: inviter.id, clickId: click.id } });
    const second = await user();
    await assert.rejects(db.invitation.create({ data: { invitedUserId: second.id, inviterId: inviter.id, clickId: click.id } }));
  });

  await t.test("only real, eligible membership approvals earn a reward", async () => {
    const member = await invite();
    const unrelated = await user();
    await changeTier(unrelated.id, { membershipTier: "VIP_PLUS" });
    assert.equal(await reward(unrelated), null);
    const disabled = await binding(member, true, false);
    const ineligible = await binding(member, false, true);
    for (const account of [disabled, ineligible]) await review(account.id, { action: "approve" });
    assert.equal(await reward(member), null);
    const eligible = await binding(member);
    await review(eligible.id, { action: "needs_review", reviewNote: "待补资料" });
    await review(eligible.id, { action: "reject", reviewNote: "未通过" });
    for (const actor of [null, inviter]) {
      assert.equal((await route(tierPath, actor, true)(member.id, { membershipTier: "VIP" })).preview, true);
      assert.equal((await route(partnerPath, actor, true)(eligible.id, { action: "approve" })).preview, true);
    }
    assert.equal(await reward(member), null);
    await Promise.all([review(eligible.id, { action: "approve" }), review(eligible.id, { action: "approve" })]);
    const credit = await reward(member);
    assert.equal(credit.amount, 88);
    assert.equal(credit.currency, null);
    assert.equal(credit.source, "PARTNER_APPROVAL");
    assert.equal(credit.approvedById, admin.id);
    await assert.rejects(route(partnerPath, assistant)(eligible.id, { action: "reject", reviewNote: "重复审核" }));
    await changeTier(member.id, { membershipTier: "MEMBER" });
    await changeTier(member.id, { membershipTier: "VIP_PLUS" });
    assert.deepEqual(await reward(member), credit);
  });

  await t.test("two approval routes racing earn exactly once; ordinary inviters qualify", async () => {
    const member = await invite();
    const account = await binding(member);
    assert.equal(inviter.membershipTier, "MEMBER");
    await Promise.all([review(account.id, { action: "approve" }), changeTier(member.id, { membershipTier: "VIP" })]);
    assert.equal(await db.invitationReward.count({ where: { invitedUserId: member.id } }), 1);
    assert.equal((await reward(member)).amount, 88);
  });

  await t.test("reward and membership roll back together on a transaction failure", async () => {
    const member = await invite();
    await assert.rejects(db.$transaction(async (tx) => {
      const previousTier = await ledger.lockInvitationMembership(tx, member.id);
      await membership.setUserMembership(tx, member.id, "VIP");
      await ledger.recordApprovedVipInvitation(tx, {
        userId: member.id, previousTier, newTier: "VIP", adminUserId: admin.id, source: "MANUAL_UPGRADE",
      });
      throw Error("rollback-test");
    }), /rollback-test/);
    assert.equal(await reward(member), null);
    assert.equal((await db.user.findUnique({ where: { id: member.id } })).membershipTier, "MEMBER");
  });

  await t.test("reservations and manual settlement are idempotent, with previous currencies kept separate", async () => {
    const owner = await user();
    const unpriced = await issue(owner);
    assert.equal((await reward(unpriced)).source, "MANUAL_UPGRADE");
    await assert.rejects(request(owner, "no-unit"), { code: "CURRENCY_UNSET" });
    await assert.rejects(request(owner, "arbitrary-unit", "USD"), { code: "NO_AVAILABLE_REWARDS" });
    process.env.INVITATION_REWARD_CURRENCY = "USD";
    const usd = await issue(owner);
    const simultaneous = await Promise.all([
      request(owner, "usd-request", "USD", "Original test desk"),
      request(owner, "usd-request", "USD", "Original test desk"),
    ]);
    const paid = simultaneous[0];
    assert.equal(simultaneous[1].id, paid.id);
    assert.equal(paid.amount, 176);
    assert.equal(paid.payoutContact, "Original test desk");
    assert.equal((await request(owner, "usd-request", "USD", "Replacement desk")).payoutContact, "Original test desk");
    assert.equal((await request(owner, "usd-request", "USD", "")).payoutContact, "Original test desk");
    assert.equal((await reward(unpriced)).currency, "USD");
    assert.equal((await reward(usd)).withdrawalId, paid.id);
    await assert.rejects(request(owner, "second-usd", "USD"), { code: "ALREADY_PENDING" });
    await assert.rejects(request(owner, "usd-request", "EUR"), { code: "REQUEST_KEY_CONFLICT" });
    await assert.rejects(decide(paid.id, "SETTLED", undefined, assistant), { code: "FORBIDDEN" });
    const repeat = await Promise.all([decide(paid.id, "SETTLED", "人工已核对"), decide(paid.id, "SETTLED", "人工已核对")]);
    assert.deepEqual(repeat[0], repeat[1]);
    assert.equal(repeat[0].reviewedById, admin.id);
    await assert.rejects(decide(paid.id, "REJECTED"), { code: "ALREADY_REVIEWED" });
    assert.equal((await request(owner, "usd-request")).status, "SETTLED");
    assert.equal((await reward(usd)).withdrawalId, paid.id);

    await issue(owner); // Already earned in USD.
    process.env.INVITATION_REWARD_CURRENCY = "EUR";
    const eur = await issue(owner);
    const historicUsd = await request(owner, "remaining-usd", "USD");
    const competing = await Promise.allSettled([request(owner, "eur-request-a"), request(owner, "eur-request-b")]);
    assert.equal(competing.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal(competing.find((result) => result.status === "rejected").reason.code, "ALREADY_PENDING");
    const openEur = competing.find((result) => result.status === "fulfilled").value;
    assert.equal(historicUsd.amount, 88);
    assert.equal(openEur.amount, 88);
    assert.equal(openEur.currency, "EUR");
    await Promise.all([decide(openEur.id, "REJECTED", "需要核对"), decide(openEur.id, "REJECTED", "需要核对")]);
    assert.equal((await reward(eur)).withdrawalId, null);
    await assert.rejects(decide(openEur.id, "SETTLED"), { code: "ALREADY_REVIEWED" });
    const again = await request(owner, "eur-resubmission");
    assert.notEqual(again.id, openEur.id);
    const history = await db.invitationWithdrawalItem.findMany({ where: { invitedUserId: eur.id } });
    assert.deepEqual(history.map((item) => item.withdrawalId).sort(), [again.id, openEur.id].sort());
    const competitors = await Promise.allSettled([decide(again.id, "SETTLED"), decide(again.id, "REJECTED")]);
    assert.equal(competitors.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal(competitors.find((result) => result.status === "rejected").reason.code, "ALREADY_REVIEWED");
  });

  await t.test("personal balances and contacts stay scoped while admins can trace returned bills", async () => {
    const reports = loadSource("lib/invitations/queries.ts", {
      "@/lib/prisma": { getPrisma: () => db }, "./ledger": ledger, "./monthly": monthly,
      "./payout-contact": loadSource("lib/invitations/payout-contact.ts"),
    });
    const originalContact = process.env.INVITATION_PAYOUT_CONTACT;
    try {
      process.env.INVITATION_PAYOUT_CONTACT = "Fixture settlement desk";
      delete process.env.INVITATION_REWARD_CURRENCY;
      const owner = await user();
      const stranger = await user();
      const member = await issue(owner);
      const available = await reports.getAccountInvitations(owner.id);
      assert.deepEqual([available.clicks, available.registrations, available.vips, available.contact], [1, 1, 1, null]);
      assert.notEqual(available.referrals[0].invitedWiseId, member.wiseUserId);
      assert.equal(Object.hasOwn(available.referrals[0], "admin"), false);
      assert.equal(JSON.stringify(available.referrals[0]).includes(member.id), false);
      assert.deepEqual(available.balances, [{ currency: null, available: 88, pending: 0, settled: 0 }]);
      process.env.INVITATION_REWARD_CURRENCY = "TST";
      const first = await request(owner, "initial");
      const pending = await reports.getAccountInvitations(owner.id, { tab: "withdrawals", page: 500 });
      assert.equal(pending.page, 1);
      assert.equal(pending.contact, "Fixture settlement desk");
      assert.equal(pending.balances[0].pending, 88);
      await decide(first.id, "REJECTED", "Test correction");
      const reissued = await request(owner, "again");
      await decide(reissued.id, "SETTLED");
      const attributedAt = new Date(member.createdAt.getTime() + 1000);
      await db.invitation.update({ where: { invitedUserId: member.id }, data: { createdAt: attributedAt } });
      const traced = await reports.getAdminInvitations({ q: first.id });
      assert.equal(traced.total, 1);
      assert.equal(traced.referrals[0].invitedWiseId, member.wiseUserId);
      assert.equal(traced.referrals[0].withdrawalId, reissued.id);
      assert.equal(traced.referrals[0].inviterWiseId, owner.wiseUserId);
      assert.deepEqual(traced.referrals[0].registeredAt, member.createdAt);
      assert.deepEqual(traced.referrals[0].admin, { invitedUserId: member.id, inviterId: owner.id, attributedAt });
      for (const wiseId of [owner.wiseUserId, member.wiseUserId]) {
        const search = await reports.getAdminInvitations({ q: wiseId.toUpperCase() });
        assert.equal(search.total, 1);
        assert.equal(search.referrals[0].admin.invitedUserId, member.id);
      }
      const paid = await reports.getAccountInvitations(owner.id, { tab: "withdrawals" });
      assert.deepEqual(paid.balances, [{ currency: "TST", available: 0, pending: 0, settled: 88 }]);
      assert.ok(paid.withdrawals.every((row) => row.reviewerWiseId === null));
      const other = await reports.getAccountInvitations(stranger.id, { tab: "withdrawals" });
      assert.equal(other.contact, null);
      assert.equal(other.total, 0);
    } finally {
      if (originalContact === undefined) delete process.env.INVITATION_PAYOUT_CONTACT;
      else process.env.INVITATION_PAYOUT_CONTACT = originalContact;
    }
  });

  await t.test("VIP-only details filter by current membership across pages without changing historical totals", async () => {
    const reports = loadSource("lib/invitations/queries.ts", {
      "@/lib/prisma": { getPrisma: () => db }, "./ledger": ledger, "./monthly": monthly,
      "./payout-contact": loadSource("lib/invitations/payout-contact.ts"),
    });
    const owner = await user();
    const otherOwner = await user();
    const vip = await invite(owner);
    const svip = await invite(owner);
    const former = await issue(owner);
    const unrelated = await invite(otherOwner);
    await db.user.update({ where: { id: vip.id }, data: {
      membershipTier: "VIP", name: "样例好友", email: "candidate-private@example.test", wechatId: "private-wechat",
    } });
    await db.user.update({ where: { id: svip.id }, data: { membershipTier: "VIP_PLUS", name: "样例 SVIP" } });
    await db.user.update({ where: { id: former.id }, data: { membershipTier: "MEMBER" } });
    await db.user.update({ where: { id: unrelated.id }, data: { membershipTier: "VIP", name: "他人所邀" } });
    for (let index = 0; index < 20; index++) await invite(owner);

    const all = await reports.getAccountInvitations(owner.id);
    const filtered = await reports.getAccountInvitations(owner.id, { vipOnly: true, page: 2 });
    assert.equal(all.vipOnly, false);
    assert.equal(all.total, 23);
    assert.equal(all.referrals.length, 20);
    assert.equal(filtered.vipOnly, true);
    assert.equal(filtered.total, 2);
    assert.equal(filtered.page, 1);
    assert.deepEqual(filtered.referrals.map((row) => row.membershipTier).sort(), ["VIP", "VIP_PLUS"]);
    const vipRow = filtered.referrals.find((row) => row.membershipTier === "VIP");
    assert.equal(vipRow.invitedName, "样例好友");
    assert.notEqual(vipRow.invitedWiseId, vip.wiseUserId);
    assert.equal(vipRow.approvedAt, null);
    assert.equal(vipRow.amount, null);
    assert.equal(Object.hasOwn(vipRow, "admin"), false);
    for (const excluded of [vip.id, vip.wiseUserId, "candidate-private@example.test", "private-wechat", "他人所邀"]) {
      assert.equal(JSON.stringify(filtered.referrals).includes(excluded), false);
    }
    for (const key of ["clicks", "registrations", "vips", "monthly", "balances"]) {
      assert.deepEqual(filtered[key], all[key]);
    }
    assert.equal(all.vips, 1);
    const lastPage = await reports.getAccountInvitations(owner.id, { page: 2 });
    const formerRow = [...all.referrals, ...lastPage.referrals].find((row) => row.amount === 88);
    assert.equal(formerRow.membershipTier, "MEMBER");
    assert.ok(formerRow.approvedAt);
    const withdrawals = await reports.getAccountInvitations(owner.id, { tab: "withdrawals", vipOnly: true });
    assert.equal(withdrawals.vipOnly, false);
    assert.equal(withdrawals.registrations, 23);
  });

  await t.test("same-period months count the owner's click, registration and approval at their individual timestamps", async () => {
    const owner = await user();
    const otherOwner = await user();
    const emptyOwner = await user();
    const beforeFebruary = new Date("2024-01-31T15:59:59.999Z");
    const startFebruary = new Date("2024-01-31T16:00:00.000Z");
    const endFebruary = new Date("2024-02-29T15:59:59.999Z");
    const startMarch = new Date("2024-02-29T16:00:00.000Z");
    const asOf = new Date("2024-03-31T05:33:22.456Z");
    const afterAsOf = new Date(asOf.getTime() + 1);
    async function events(inviterId, clickAt, registeredAt, approvedAt) {
      const member = await user();
      const click = await db.invitationClick.create({ data: { inviterId, createdAt: clickAt } });
      await db.invitation.create({ data: { invitedUserId: member.id, inviterId, clickId: click.id, createdAt: registeredAt } });
      await db.invitationReward.create({ data: { invitedUserId: member.id, approvedAt, approvedById: admin.id, source: "MANUAL_UPGRADE" } });
    }
    await events(owner.id, startFebruary, endFebruary, startMarch);
    await events(owner.id, startMarch, asOf, asOf);
    await events(owner.id, afterAsOf, afterAsOf, afterAsOf);
    await events(owner.id, beforeFebruary, startFebruary, endFebruary);
    await events(otherOwner.id, startMarch, startMarch, startMarch);
    const getActivity = inviterId => db.$transaction(tx => monthly.getMonthlyInvitationActivity(tx, inviterId, asOf),
      { isolationLevel: "RepeatableRead" });
    const currentDates = { startDay: "2024-03-01", endDay: "2024-03-31" };
    const previousDates = { startDay: "2024-02-01", endDay: "2024-02-29" };
    assert.deepEqual(await getActivity(owner.id), {
      current: { ...currentDates, clicks: 1, registrations: 1, vips: 2 },
      previous: { ...previousDates, clicks: 1, registrations: 2, vips: 1 },
    });
    assert.deepEqual(await getActivity(emptyOwner.id), {
      current: { ...currentDates, clicks: 0, registrations: 0, vips: 0 },
      previous: { ...previousDates, clicks: 0, registrations: 0, vips: 0 },
    });
  });
});
