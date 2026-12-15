import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader, loadTsModule } from "./helpers/load-ts-module.mjs";

const record = (date, time, title, category, impact) => ({
  date, time, title, category, impact, description: "关注预期差", dailyTopic: "us-data",
});

const data = [
  record("2026-12-15", "盘前", "公司财报", "美股财报", "medium"),
  record("2026-12-14", "22:30", "央行讲话", "宏观", "high"),
  record("2026-12-07", "21:30", "前一周经济指标", "经济数据", "medium"),
  record("2026-12-14", "21:30", "经济指标", "经济数据", "high"),
  record("2027-01-04", "22:00", "未来一周数据", "经济数据", "low"),
];

const loadFixture = calendarRecords => createTsLoader({
  "@/lib/calendar-events.json": calendarRecords,
})("lib/market-calendar.ts");
const { getMarketCalendar, getMarketCalendarWeekStart } = loadFixture(data);

test("market calendar groups real records by Beijing Mondays and keeps event times and counts", () => {
  const { weeks, coverage, featuredWeek } = getMarketCalendar("2026-12-14");

  assert.deepEqual(weeks.map(week => week.start), ["2027-01-04", "2026-12-14", "2026-12-07"]);
  assert.equal(featuredWeek.end, "2026-12-20");
  assert.deepEqual(featuredWeek.events.map(event => event.title), ["经济指标", "央行讲话", "公司财报"]);
  assert.deepEqual(featuredWeek.focus.map(event => event.title), ["经济指标", "央行讲话"]);
  assert.deepEqual(featuredWeek.counts, { 宏观: 1, 经济数据: 1, 美股财报: 1 });
  assert.deepEqual(coverage, {
    firstDate: "2026-12-07",
    lastDate: "2027-01-04",
    eventCount: 5,
    weekCount: 3,
  });
  assert.equal(getMarketCalendarWeekStart("2027-01-01"), "2026-12-28");
});

test("weekend preview switches only to an available next week and sparse archives never invent dates", () => {
  for (const [today, expectedStart] of [
    ["2026-12-11", "2026-12-07"],
    ["2026-12-12", "2026-12-14"],
    ["2026-12-13", "2026-12-14"],
    ["2026-12-19", "2026-12-14"],
    ["2026-12-21", "2027-01-04"],
    ["2027-01-11", "2027-01-04"],
  ]) {
    assert.equal(getMarketCalendar(today).featuredWeek.start, expectedStart, today);
  }
  const empty = loadFixture([]).getMarketCalendar("2026-12-13");
  assert.deepEqual(empty.weeks, []);
  assert.equal(empty.featuredWeek, undefined);
  assert.equal(empty.coverage.eventCount, 0);
  assert.equal(empty.coverage.firstDate, undefined);
  assert.equal(empty.coverage.lastDate, undefined);
});

test("the spotlight keeps today's events even when the weekend preview moves to next week", () => {
  const saturday = record("2026-12-12", "03:00", "周六活动", "宏观", "medium");
  const { getMarketDaySpotlight, getMarketDayEvents, marketDayPreviews } = loadFixture([...data, saturday]);
  assert.equal(getMarketDaySpotlight(saturday.date).highlight.title, saturday.title);
  assert.equal(getMarketDaySpotlight("2026-12-13").highlight.date, "2026-12-14");
  assert.equal(getMarketDaySpotlight("2027-01-05").highlight, undefined);
  assert.equal(getMarketDayEvents("2026-12-13").length, 0);
  assert.equal(marketDayPreviews["2026-12-14"].href, "/daily/us-data-2026-12-14");
  assert.equal(marketDayPreviews["2026-12-14"].count, 2);
});

test("calendar sitemap publishes only recorded weeks and days without using event dates for lastmod", () => {
  const { default: sitemap } = loadTsModule("app/sitemap.ts");
  const { getMarketCalendar: loadCalendar, getMarketCalendarWeekPath, getMarketDayPath, MARKET_CALENDAR_PATH, MARKET_DAILY_PATH } =
    loadTsModule("lib/market-calendar.ts");
  const actual = sitemap().filter(entry => {
    const pathname = new URL(entry.url).pathname;
    return pathname === MARKET_CALENDAR_PATH || pathname.startsWith(`${MARKET_CALENDAR_PATH}/`) ||
      pathname === MARKET_DAILY_PATH || pathname.startsWith(`${MARKET_DAILY_PATH}/`);
  });
  const { weeks } = loadCalendar();
  const days = [...new Set(weeks.flatMap(week => week.events.map(event => event.date)))].sort().reverse();
  const { marketStories } = loadTsModule("lib/market-notes.ts");
  const expected = [MARKET_CALENDAR_PATH, MARKET_DAILY_PATH, ...weeks.map(week => getMarketCalendarWeekPath(week.start)), ...days.map(getMarketDayPath), ...marketStories.map(s => s.href)];

  assert.deepEqual(actual.map(entry => new URL(entry.url).pathname), expected);
  const records = loadTsModule("lib/market-notes.json");
  const lastEdits = new Map();
  for (const story of marketStories) lastEdits.set(story.href, story.latest.recordedAt);
  for (const record of records) {
    lastEdits.set(MARKET_DAILY_PATH, record.recordedAt);
    lastEdits.set(getMarketDayPath(record.date), record.recordedAt);
  }
  for (const entry of actual) {
    assert.equal(entry.lastModified, lastEdits.get(new URL(entry.url).pathname));
  }
});

test("daily links identify the subject, resolve exactly, and have one canonical URL per recorded day", () => {
  const { marketDays, getMarketDaySlug, getMarketDayForSlug, getMarketDayPath, marketDayPreviews } =
    loadTsModule("lib/market-calendar.ts");
  assert.equal(getMarketDayPath("2026-12-15"), "/daily/us-ppi-oracle-earnings-2026-12-15");
  assert.equal(getMarketDayPath("2026-12-10"), "/daily/us-cpi-fed-rates-2026-12-10");
  for (const date of marketDays) {
    const slug = getMarketDaySlug(date);
    assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*-\d{4}-\d{2}-\d{2}$/);
    assert.equal(getMarketDayForSlug(slug), date);
    assert.equal(marketDayPreviews[date].href, "/daily/" + slug);
    assert.equal(getMarketDayForSlug("wrong-topic-" + date), undefined);
  }
});

test("previous date-only URLs issue a permanent redirect with original parameters, never redirect missing dates", async () => {
  const { GET } = loadTsModule("app/market-calendar/daily/[date]/route.ts");
  const visit = date => GET(new Request("https://www.wise-invest.org/market-calendar/daily/" + date + "?ref=weekly&tag=a%20b"),
    { params: Promise.resolve({ date }) });
  const response = await visit("2026-12-15");
  assert.equal(response.status, 308);
  assert.equal(response.headers.get("location"), "/daily/us-ppi-oracle-earnings-2026-12-15?ref=weekly&tag=a%20b");
  assert.equal((await visit("2026-99-30")).status, 404);
});
