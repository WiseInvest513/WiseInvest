import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { suggestMarketDayTopic } from "../scripts/market-day-topic.mjs";

const records = JSON.parse(readFileSync(new URL("../lib/calendar-events.json", import.meta.url), "utf8"));
const event = (title, category = "经济数据", impact = "high") => ({ title, category, impact });
const earnings = title => event(title, "美股财报");

test("a new day gets a short subject without copying its date or existing editorial override", () => {
  const days = new Map();
  for (const { date, title, category, impact } of records) {
    if (!days.has(date)) days.set(date, []);
    days.get(date).push(Object.freeze({ title, category, impact }));
  }
  for (const events of days.values()) {
    const subject = suggestMarketDayTopic(Object.freeze(events));
    assert.match(subject, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(subject.length <= 60);
    assert.doesNotMatch(subject, /\d{4}-\d{2}-\d{2}/);
  }
  assert.equal(suggestMarketDayTopic(days.get("2026-12-10")), "us-cpi-fed-rates");
  assert.equal(suggestMarketDayTopic(days.get("2026-12-15")), "us-ppi-oracle-earnings");
  assert.equal(suggestMarketDayTopic(days.get("2026-12-16")), "us-retail-sales-jabil-earnings");
});

test("impact, distinct subjects and company tickers determine the two most relevant terms", () => {
  assert.equal(suggestMarketDayTopic([
    event("美国 CPI", "经济数据", "low"),
    earnings("英伟达（NVDA）财报"), earnings("英伟达业绩电话会"),
    earnings("微软 (MSFT) 财报"), earnings("苹果财报"),
  ]), "nvidia-microsoft-earnings");
  assert.equal(suggestMarketDayTopic([earnings("百富门（BF.B）财报")]), "bf-b-earnings");
  assert.equal(suggestMarketDayTopic([earnings("Visa财报")]), "visa-earnings");
  assert.equal(suggestMarketDayTopic([event("美国Q3 GDP"), event("美国核心PCE")]), "us-pce-gdp");
  assert.equal(suggestMarketDayTopic([event("美国非农就业报告")]), "us-nonfarm-payrolls");
  assert.equal(suggestMarketDayTopic([event("美国非农生产率")]), "us-productivity");
  assert.equal(suggestMarketDayTopic([event("美联储 FOMC 会议纪要", "宏观")]), "fomc-minutes");
});

test("unrecognized headlines retain a meaningful category instead of malformed URL fragments", () => {
  assert.equal(suggestMarketDayTopic([event("新指标")]), "economic-data");
  assert.equal(suggestMarketDayTopic([event("政策会议", "宏观")]), "macro-events");
  assert.equal(suggestMarketDayTopic([earnings("某公司业绩")]), "company-earnings");
  assert.equal(suggestMarketDayTopic([earnings("A".repeat(80))]), "company-earnings");
  assert.equal(suggestMarketDayTopic([]), "market-events");
});
