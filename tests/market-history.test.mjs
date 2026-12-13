import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const day = "2026-12-10";
const event = (title, category, date = day) => ({
  date, time: "21:30", title, category, impact: "high", description: "关注核心 PCE 和 CPI 走势", dailyTopic: "us-prices",
});

const load = createTsLoader({
  "@/lib/calendar-events.json": [
    event("美国 11 月 CPI", "经济数据"),
    event("纽约联储消费者预期调查", "经济数据"),
    event("FOMC 会议纪要", "宏观"),
    event("美联储议息新闻发布会", "宏观"),
    event("某公司 PPI 财报", "美股财报"),
    event("美国 11 月 PPI", "经济数据", "2026-12-11"),
    event("美国 11 月 PCE", "经济数据", "2026-12-12"),
  ],
  "@/lib/market-releases": {
    marketReleases: [
      { topic: "CPI", date: "2026-12-11" },
      { topic: "CPI", date: day },
      { topic: "PPI", date: day },
    ],
  },
});
const { getMarketHistory, previousPriceReport } = load("lib/market-history.ts");

test("the previous price report links to an earlier release of the same indicator only", () => {
  assert.equal(previousPriceReport(event("美国 11 月 CPI", "经济数据")), undefined);
  assert.equal(previousPriceReport(event("美国 12 月 CPI", "经济数据", "2026-12-13")).date, day);
  assert.equal(previousPriceReport(event("某公司 CPI 财报", "美股财报", "2026-12-13")), undefined);
  assert.equal(previousPriceReport(event("美国 12 月 PPI", "经济数据", "2026-12-13")).date, "2026-12-11");
});

test("market history groups past events once by subject and counts distinct Beijing dates", () => {
  assert.equal(getMarketHistory(day).total, 0);
  const { topics, days, total } = getMarketHistory("2026-12-11");
  assert.equal(total, 5);
  assert.deepEqual(days, [day]);
  assert.deepEqual(topics.map(group => [group.topic, group.events.length, group.dates.length]), [
    ["CPI", 1, 1], ["美联储", 2, 1], ["美股财报", 1, 1], ["其他事件", 1, 1],
  ]);
});

test("historical outcomes require the same topic and date as an archived calendar entry", () => {
  const { topics, days } = getMarketHistory("2026-12-12");
  assert.deepEqual(days, ["2026-12-11", day]);
  assert.equal(topics.find(group => group.topic === "CPI").release.date, day);
  assert.equal(topics.find(group => group.topic === "PPI").release, undefined);
});
