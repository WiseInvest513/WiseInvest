import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const load = createTsLoader({
  "@/lib/prisma": { isDatabaseConfigured: () => false, getPrisma: () => { throw Error("fallback catalogue must not access DB"); } },
});
const { getVipApplicationOptions } = load("lib/vip/application-options.ts");
const { getPartnerIdentifierError, normalizePartnerIdentifier } = load("lib/vip/partner-identifier.ts");

test("application catalogue includes selectable brokers, exchanges and other, with current shared channel identity", async () => {
  const options = await getVipApplicationOptions();
  for (const slug of ["bbae", "galaxy-securities", "bit-securities", "binance", "bitget", "okx", "bybit", "gate", "kraken", "other"]) {
    assert.ok(options.some(option => option.slug === slug), `${slug} must be selectable`);
  }
  assert.ok(!options.some(option => option.slug === "mp-card"));
  assert.equal(new Set(options.map(option => option.slug)).size, options.length);
  const bbae = options.find(option => option.slug === "bbae");
  const { registrationChannels } = load("lib/registration-channels.ts");
  assert.equal(bbae.referralCode, registrationChannels.bbae.code);
  assert.equal(bbae.tutorialHref, registrationChannels.bbae.tutorial);
  assert.equal(bbae.iconSrc, registrationChannels.bbae.iconSrc);
  assert.notEqual(options.find(option => option.slug === "bit-securities").type, options.find(option => option.slug === "bit").type);
});

test("known UID lengths stay exact strings, including leading zeros and an 18-digit OKX identifier", () => {
  for (const [slug, digits] of [["binance", 10], ["bitget", 10], ["bybit", 9], ["gate", 8], ["okx", 18]]) {
    const value = "0" + "9".repeat(digits - 1);
    assert.equal(normalizePartnerIdentifier(slug, value), value);
    assert.equal(getPartnerIdentifierError(slug, value), null);
    for (const invalid of [value.slice(1), value + "9", "a" + value.slice(1), value.slice(0, -1) + " "]) {
      assert.notEqual(getPartnerIdentifierError(slug, invalid), null);
    }
  }
  assert.equal(getPartnerIdentifierError("bbae", "ab"), "UID / 账户标识长度需要在 3 到 80 个字符之间。");
  assert.equal(getPartnerIdentifierError("bbae", "x".repeat(80)), null);
  assert.notEqual(getPartnerIdentifierError("bbae", "x".repeat(81)), null);
});
