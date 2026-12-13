import assert from "node:assert/strict";
import test from "node:test";
import { loadTsModule } from "./helpers/load-ts-module.mjs";

const { makeWeekCalendar, makeWeekImage, posterDays } = loadTsModule("app/market-calendar/week-export.ts");
const dataRelease = {
  id: "2026-12-15-21:30-消费者价格指数",
  date: "2026-12-15",
  time: "21:30",
  title: "消费者价格指数",
  description: "关注价格变化",
  category: "经济数据",
  impact: "high",
};
const beijing = (date, time) => Date.parse(`${date}T${time}:00+08:00`);

test("weekly poster paints impact backgrounds below the watermark and event titles above it", async t => {
  const draws = [];
  const context = {
    measureText: value => ({ width: value.length * 12, actualBoundingBoxAscent: 10, actualBoundingBoxDescent: 3 }),
    fillRect() { draws.push(this.fillStyle); },
    fillText(value) { draws.push(value); },
    drawImage() {}, beginPath() {}, arc() {}, roundRect() {}, clip() {}, fill() {},
    save() {}, restore() {}, scale() {}, translate() {},
  };
  const canvas = { getContext: () => context, toBlob: resolve => resolve(new Blob()) };
  const browser = {
    Image: class { naturalWidth = 582; naturalHeight = 159; async decode() {} },
    document: { fonts: { ready: Promise.resolve() }, createElement: () => canvas },
  };
  for (const [key, stub] of Object.entries(browser)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    globalThis[key] = stub;
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else delete globalThis[key];
    });
  }
  const events = ["medium", "high", "low"].map(impact => ({ ...dataRelease, impact, title: `事件-${impact}` }));
  await makeWeekImage("2026-12-14", "2026-12-20", events, false);
  const watermark = draws.indexOf("WiseInvest");
  assert.ok(watermark >= 0);
  const colors = ["#FFF5D9", "#FFE8EB", "#E0F7EE"];
  assert.deepEqual(draws.slice(0, watermark).filter(value => colors.includes(value)), colors);
  for (const { title } of events) assert.ok(draws.lastIndexOf(title) > watermark, title);
  for (const label of ["重要", "中等", "低影响"]) assert.ok(draws.some(value => value.includes(label)), label);
});

test("poster keeps the full day count, later highlights and weekend data in calendar order", () => {
  const regular = Array.from({ length: 8 }, (_, index) => ({
    ...dataRelease, title: `普通事件 ${index}`, impact: "medium",
  }));
  const evening = { ...dataRelease, category: "美股财报", time: "盘后" };
  const saturday = { ...dataRelease, category: "宏观", date: "2026-12-19" };
  const [weekday, weekend] = posterDays([...regular, evening, saturday]);
  assert.equal(weekday.total, 9);
  assert.deepEqual(weekday.entries, [...regular.slice(0, 5), evening]);
  assert.deepEqual(weekend, { date: saturday.date, total: 1, entries: [saturday] });
  assert.deepEqual(posterDays([]), []);
});

test("a full week exports only timed highlights unless the week has no high-impact events", () => {
  const regular = { ...dataRelease, impact: "medium", time: "22:30" };
  const now = beijing("2026-12-14", "10:00");
  assert.equal(makeWeekCalendar([dataRelease, regular], now), makeWeekCalendar([dataRelease], now));
  assert.equal(makeWeekCalendar([{ ...dataRelease, time: "盘前" }, regular], now), null);
  assert.match(makeWeekCalendar([regular], now), /DTSTART:20261215T143000Z/);
});

test("market calendar records precise Beijing event times and defaults to the preceding 20:00", () => {
  const calendar = makeWeekCalendar([dataRelease], beijing("2026-12-13", "20:00"));
  assert.match(calendar, /DTSTART:20261215T133000Z\r\n/);
  assert.match(calendar, /TRIGGER:-PT1530M\r\n/);
});

test("same-day calendar reminders use 20:00 if future, otherwise only a feasible lead time", () => {
  assert.match(makeWeekCalendar([dataRelease], beijing("2026-12-15", "18:00")), /TRIGGER:-PT90M/);
  assert.match(makeWeekCalendar([dataRelease], beijing("2026-12-15", "20:10")), /TRIGGER:-PT30M/);
  const imminent = makeWeekCalendar([dataRelease], beijing("2026-12-15", "21:20"));
  assert.match(imminent, /BEGIN:VEVENT/);
  assert.doesNotMatch(imminent, /BEGIN:VALARM/);
});

test("calendar export excludes completed events and approximate times", () => {
  const events = [dataRelease, ...["盘前", "盘后", "全天", "25:10"].map((time) => ({
    ...dataRelease, date: "2026-12-16", time,
  }))];
  assert.equal(makeWeekCalendar(events, beijing("2026-12-15", "21:30")), null);
});

test("calendar export escapes text and folds UTF-8 content lines without damaging Chinese", () => {
  const description = "关注，".repeat(38) + ",;\\\n利率";
  const calendar = makeWeekCalendar([{ ...dataRelease, description }], beijing("2026-12-14", "08:00"));
  for (const line of calendar.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75);
  const unfolded = calendar.replace(/\r\n /g, "");
  const escaped = "关注，".repeat(38) + "\\,\\;\\\\\\n利率";
  assert.ok(unfolded.includes(`DESCRIPTION:${escaped}\r\n`));
});
