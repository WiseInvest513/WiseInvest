import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { createTsLoader } from "./helpers/load-ts-module.mjs";
import { vipCardReport } from "../scripts/vip-card-report.mjs";

test("card status is private and takes account of existing memberships and corrections", async () => {
  for (const [tier, statuses, expected] of [
    ["VIP", ["PENDING"], "ACTIVE"], ["VIP_PLUS", [], "ACTIVE"],
    ["MEMBER", ["REJECTED", "PENDING", "NEEDS_REVIEW"], "NEEDS_REVIEW"],
    ["MEMBER", ["PENDING", "REJECTED"], "PENDING"],
    ["MEMBER", ["REJECTED"], "REJECTED"], ["MEMBER", [], "NEW"],
  ]) {
    const load = createTsLoader({
      "@/auth": { auth: async () => ({ user: { id: "viewer", membershipTier: tier } }) },
      "@/lib/prisma": { getPrisma: () => ({ partnerAccount: {
        async findMany({ where, select }) {
          assert.equal(tier, "MEMBER");
          assert.equal(where.userId, "viewer");
          assert.deepEqual(select, { status: true });
          return statuses.map(status => ({ status }));
        },
      } }) },
    });
    const result = await load("app/api/account/vip-card/route.ts").GET();
    assert.deepEqual(await result.json(), { status: expected });
    assert.match(result.headers.get("cache-control"), /private, no-store/);
  }
});

function browser(t) {
  const events = [];
  const load = createTsLoader({ "@vercel/analytics": { track: (...args) => events.push(args) } });
  const api = load("lib/vip/card-tracking.ts");
  const store = new Map();
  const document = Object.assign(new EventTarget(), { hidden: false, cookie: "" });
  const globals = {
    document, location: { protocol: "https:", pathname: "/daily" },
    sessionStorage: {
      getItem: key => store.get(key), setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key),
    },
    IntersectionObserver: class {
      constructor(cb, opts) {
        assert.equal(opts.threshold, 0.5);
        this.cb = cb;
      }
      observe(el) { el.ratio = value => this.cb([{ intersectionRatio: value }]); }
      disconnect() {}
    },
  };
  for (const [key, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => original ? Object.defineProperty(globalThis, key, original) : delete globalThis[key]);
  }
  return { api, events, store };
}

test("only a continuous foreground second with half the card visible counts once", t => {
  const { api, events } = browser(t);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const element = { isConnected: true };
  const stop = api.watchVipCard(element, "daily");
  element.ratio(0.49);
  t.mock.timers.tick(2000);
  element.ratio(0.8);
  t.mock.timers.tick(999);
  document.hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  t.mock.timers.tick(2000);
  document.hidden = false;
  document.dispatchEvent(new Event("visibilitychange"));
  t.mock.timers.tick(999);
  assert.deepEqual(events, []);
  t.mock.timers.tick(1);
  document.dispatchEvent(new Event("visibilitychange"));
  t.mock.timers.tick(2000);
  assert.deepEqual(events, [["vip_card_impression", { source: "daily" }]]);
  stop();
});

test("application attribution needs a foreground destination and expires after ten minutes", t => {
  const { api, events, store } = browser(t);
  api.beginVipCardVisit("platform", "dialog");
  api.finishVipCardVisit();
  assert.equal(document.cookie, "");
  location.pathname = "/vip/apply";
  document.hidden = true;
  api.finishVipCardVisit();
  assert.equal(events.length, 1);
  document.hidden = false;
  api.finishVipCardVisit();
  api.finishVipCardVisit();
  assert.deepEqual(events, ["click", "arrival"].map(name => ["vip_card_" + name, { source: "platform", via: "dialog" }]));
  assert.equal(document.cookie, "wise_vip_card=platform; Path=/api/account/partner-accounts; Max-Age=1800; SameSite=Lax; Secure");
  document.cookie = "";
  for (const payload of [{ source: "unknown", at: Date.now() }, { source: "series", at: Date.now() - 600001 }]) {
    store.set("wise:vip-card:pending", JSON.stringify({ ...payload, via: "card" }));
    api.finishVipCardVisit();
  }
  assert.equal(events.length, 2);
  assert.equal(document.cookie, "");
});

test("aggregate counts deduplicate approvals, exclude repeats and match the submitted account", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE audit_logs (id INTEGER PRIMARY KEY, target_user_id TEXT, action TEXT, metadata TEXT, created_at INTEGER)");
    const add = db.prepare("INSERT INTO audit_logs (target_user_id, action, metadata, created_at) VALUES (?,?,?,?)");
    let at = 0;
    function log(user, action, partnerAccountId, extra = {}) {
      add.run(user, action, JSON.stringify({ partnerAccountId, ...extra }), ++at);
    }
    for (const user of ["a", "b", "c", "d"]) {
      if (user === "d") log(user, "PARTNER_ACCOUNT_SUBMITTED", "other");
      log(user, "PARTNER_ACCOUNT_SUBMITTED", user, { vipCardSource: "platform" });
    }
    log("a", "PARTNER_ACCOUNT_SUBMITTED", "a", { resubmitted: true });
    for (const user of ["a", "a", "b"]) log(user, "PARTNER_ACCOUNT_APPROVED", user);
    log("a", "MEMBERSHIP_UPGRADED", "a", { previousTier: "MEMBER" });
    log("a", "MEMBERSHIP_UPGRADED", "a", { previousTier: "VIP" });
    log("b", "MEMBERSHIP_UPGRADED", "b", { previousTier: "VIP" });
    log("c", "PARTNER_ACCOUNT_APPROVED", "other");
    const rows = db.prepare(vipCardReport).all();
    assert.deepEqual(rows.map(r => ({ ...r })), [
      { source: "platform", submitted: 3, verified: 2, activated: 1, verification_percent: 66.7 },
    ]);
  } finally {
    db.close();
  }
});
