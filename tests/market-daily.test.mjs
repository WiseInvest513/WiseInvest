import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { append, bodyLength, monitor, timing, validate, watch } from "../scripts/market-daily.mjs";
import { artworkFiles, ensureArtwork } from "../scripts/daily-artwork.mjs";
import { createTsLoader, loadTsModule } from "./helpers/load-ts-module.mjs";

const ppi = { date: "2026-12-15", title: "美国11月PPI与核心PPI", time: "21:30", impact: "high", category: "经济数据", description: "价格", dailyTopic: "us-ppi" };
const calendar = [ppi, { ...ppi, title: "其他事件", impact: "medium" }];
const timestamp = local => Date.parse("2026-12-" + local + ":00+08:00");

test("look ahead on Sunday and isolate upstream-only dates without changing the local calendar", () => {
  const monday = { ...ppi, date: "2026-12-21" };
  const now = timestamp("20T21:35");
  assert.equal(monitor(calendar, [], timestamp("19T17:35")).calendarExpired, false);
  const gap = monitor(calendar, [], now, [monday]);
  assert.equal(gap.calendarExpired, true);
  assert.equal(gap.pendingCalendar[0].stage, "preview");
  assert.equal(gap.tasks.length, 0);
  const synced = monitor([...calendar, monday], [], now, [monday]);
  assert.equal(synced.calendarExpired, false);
  assert.equal(synced.tasks.length, 1);
  assert.equal(synced.pendingCalendar.length, 0);
});
// Keep validation and stage tests independent of subsequent editorial changes.
const figure = {
  title: "美国 PPI", period: "测试期", heading: "商品和服务如何变化？", unit: "%",
  caption: "商品和服务的环比变化", source: 0, afterSection: 1,
  rows: [{ label: "商品", value: 1 }, { label: "服务", value: -1 }],
};
const sample = stage => ({
  date: ppi.date, event: ppi.title, stage, title: stage, summary: "摘要",
  ...(["preview","result"].includes(stage) ? {
    intro: "大家好，我是 WiseInvest。", author: "WiseInvest", tags: ["宏观数据", "PPI"],
    visual: figure,
    secondVisual: {
      ...figure, heading: "服务价格有哪些变化？", caption: "服务分项的环比变化", afterSection: 2,
      rows: [{ label: "运输", value: 2 }, { label: "贸易", value: 0 }, { label: "其他", value: -3 }],
    },
  } : {}),
  ...(stage === "preview" ? { slug: "us-ppi-2026-11" } : {}),
  sections: ["preview","result"].includes(stage)
    ? ["怎么看这个数字？", "这与上期有哪些不同？", "接下来要看什么？"].map((heading,i) => ({
        heading, paragraphs: ["甲乙丙"[i].repeat(300)],
      }))
    : [{ heading: "市场如何反应？", paragraphs: ["本次反应"] }],
  sources: [{ name: "原文", url: "https://www.bls.gov/" }],
  ...(["reaction", "review"].includes(stage) ? { window: "美东交易时段" } : {}),
});

test("only high priority events enter the queue, one pending step per event, no rewind", () => {
  let records = [];
  const pending = when => watch(calendar, records, timestamp(when)).map(task => task.stage);
  const record = (stage, when) => { records = append(calendar, records, [sample(stage)], timestamp(when)); };
  assert.deepEqual(pending("14T21:29"), []);
  assert.deepEqual(pending("15T12:00"), ["preview"]);
  record("preview", "15T12:00");
  assert.deepEqual(pending("15T21:29"), []);
  assert.deepEqual(pending("15T21:30"), ["result"]);
  record("result", "15T21:34");
  assert.deepEqual(pending("15T21:35"), ["reaction"]);
  record("reaction", "15T22:00");
  assert.deepEqual(pending("16T04:59"), []);
  assert.deepEqual(pending("16T05:01"), ["review"]);
  record("review", "16T05:20");
  assert.deepEqual(pending("16T05:35"), []);
  assert.equal(records[0].title, "preview");
  assert.equal(records.length, 4);
  assert.equal(watch(calendar, [], timestamp("19T06:00")).length, 0);
});

test("session labels use the existing Beijing day and NY daylight saving offset", () => {
  const times = (date, time) => timing({ date, time });
  assert.equal(times(ppi.date,"盘后").start, timestamp("15T05:00"));
  assert.equal(times(ppi.date,"盘后").review, timestamp("16T05:00"));
  assert.equal(times(ppi.date,"盘前").start, timestamp("15T17:00"));
  assert.equal(times("2026-07-14","盘后").start, Date.parse("2026-07-14T04:00:00+08:00"));
  assert.equal(times("2026-07-14","盘前").start, Date.parse("2026-07-14T16:00:00+08:00"));
  assert.equal(times("2026-12-19","盘后").review, timestamp("22T05:00"));
});

test("no duplicate imports, pre-release results, invented windows, silent edits or premature close", () => {
  const now = timestamp("15T21:45");
  const result = { ...sample("result"), slug: "us-ppi-2026-11" };
  const records = append(calendar, [], [result], now);
  assert.deepEqual(append(calendar, records, [result], now+1000), records);
  assert.throws(() => append(calendar, records, [{...result, title: "覆盖"}], now));
  assert.throws(() => append(calendar, [], [result], now - 3600000));
  assert.throws(() => append(calendar, [], [sample("preview")], now));
  assert.throws(() => append(calendar, [], [sample("reaction")], now));
  assert.throws(() => append(calendar, records, [{...sample("reaction"), window:""}], now));
  assert.throws(() => append(calendar, records, [sample("review")], now));
  assert.throws(() => append(calendar, [], [{...result, sources:[]}], now));
  assert.throws(() => append(calendar, [], [{...result, sources:[{ name:"a", url:"http://example.com" }]}], now));
  assert.throws(() => validate([], records, now));
  assert.throws(() => validate(calendar, records, now-1));
  assert.equal(append(calendar, records, [sample("review")],timestamp("16T06:00")).length, 2);
});

test("the original preview stays with the result, only actual values enter historical comparisons", () => {
  const preview = append(calendar, [], [sample("preview")], timestamp("15T13:00"));
  const loader = records => createTsLoader({ "@/lib/calendar-events.json": calendar, "@/lib/market-notes.json": records });
  const loadEarly = loader(preview);
  assert.ok(!loadEarly("lib/market-releases.ts").marketReleases.some(n=>n.date===ppi.date));
  const actual = { ...sample("result"), monthly: { period:"2026-11", change: 0 } };
  const load = loader(append(calendar, preview, [actual, sample("reaction")], timestamp("15T22:00")));
  const stories = load("lib/market-notes.ts").marketStories;
  assert.equal(stories.length, 1);
  assert.equal(stories[0].lead.stage, "result");
  assert.deepEqual(stories[0].entries.map(n=>n.stage), ["preview","result","reaction"]);
  assert.equal(stories[0].latest.stage, "reaction");
  assert.equal(stories[0].href, "/daily/us-ppi-2026-11");
  assert.equal(stories[0].href, loadEarly("lib/market-notes.ts").marketStories[0].href);
  assert.equal(load("lib/market-releases.ts").marketReleases[0].href, stories[0].href);
  assert.equal(load("lib/market-history.ts").earlierPriceReport("PPI", "2026-12-17").monthly.change, 0);
});

test("published records resolve to independent URLs, never fragments or day URLs", () => {
  const records = loadTsModule("lib/market-notes.json");
  validate(loadTsModule("lib/calendar-events.json"), records);
  const { marketStories } = loadTsModule("lib/market-notes.ts");
  assert.equal(new Set(marketStories.map(s=>s.href)).size, marketStories.length);
  const { getMarketDayForSlug } = loadTsModule("lib/market-calendar.ts");
  const { getStoryBySlug, getEventStory } = loadTsModule("lib/market-notes.ts");
  for (const s of marketStories) {
    assert.match(s.href, /^\/daily\/[a-z0-9-]+$/);
    assert.equal(getMarketDayForSlug(s.slug), undefined);
    assert.equal(getStoryBySlug(s.slug), s);
    assert.equal(getEventStory(s.event), s);
  }
  assert.equal(marketStories.flatMap(s=>s.entries).length, records.length);
});

test("short names are unique and frozen, and calendar-day addresses are reserved", () => {
  const now = timestamp("15T12:00");
  const start = sample("preview");
  for (const slug of ["", "日历", "a/b", "monthly-2026-12-15"]) {
    assert.throws(() => append(calendar, [], [{ ...start, slug }], now));
  }
  assert.throws(() => append(calendar, [], [start, { ...start, event: calendar[1].title }], now));
  const records = append(calendar, [], [start], now);
  assert.throws(() => append(calendar, records, [{ ...sample("result"), slug: "renamed" }], timestamp("15T22:00")));
});

test("a new result leads with one introduction and appends numbered follow-ups without losing the preview", () => {
  const first = { ...sample("preview"), intro: "原来的关注点" };
  const notes = append(calendar, [], [first], timestamp("15T12:00"));
  const records = append(calendar, notes, [sample("result"), sample("reaction")], timestamp("15T21:38"));
  const load = createTsLoader({ "@/lib/calendar-events.json": calendar, "@/lib/market-notes.json": records });
  const { marketStories, storyMarkdown } = load("lib/market-notes.ts");
  const story = marketStories[0];
  const body = storyMarkdown(story.entries.slice(story.entries.indexOf(story.lead)));
  assert.match(body, /## 一、怎么看这个数字？/);
  assert.match(body, /## 四、市场如何反应？/);
  assert.doesNotMatch(body, /原来的关注点/);
  assert.match(storyMarkdown([story.entries[0]]), /原来的关注点/);
  assert.equal(load("lib/market-article-links.ts").getArticleMarketLinks("VIP002")[0].href, story.href);
});

test("both lead stages require WiseInvest, relevant tags and two independent sourced figures", () => {
  const note = sample("preview");
  for (const patch of [{author:""}, {author:"Wise"}, {tags:["宏观数据","CPI"]}, {visual:undefined}, {secondVisual:undefined},
    {visual:{...note.visual,source:4}}, {visual:{...note.visual,rows:[{label:"X",value:NaN}]}},
    {secondVisual:{...note.secondVisual,source:4}}, {secondVisual:{...note.secondVisual,afterSection:1}},
    {secondVisual:{...note.secondVisual,rows:[...note.visual.rows].reverse()}},
    {secondVisual:{...note.secondVisual,rows:[...note.secondVisual.rows,{label:"其他测试",value:Infinity}]}},
    {sections:note.sections.map(s=>({...s,paragraphs:["| 数字 |".repeat(700)]}))}]) {
    assert.throws(() => append(calendar, [], [{...note,...patch}], timestamp("15T12:00")));
    assert.throws(() => append(calendar, [], [{...note,stage:"result",...patch}], timestamp("15T22:00")));
  }
  assert.throws(() => append(calendar, [], [note], timestamp("14T21:29")), /24 小时/);
  const history = append(calendar, [], [{ ...note, stage:"result" }], timestamp("15T22:00"));
  for (const stage of ["reaction","review"]) {
    assert.throws(() => append(calendar, history, [{ ...sample(stage), secondVisual: figure }], timestamp("16T06:00")), /沿用/);
  }
});

test("the 900 Han character threshold excludes tables and links", () => {
  for (const stage of ["preview", "result"]) {
    const time = timestamp(stage === "preview" ? "15T12:00" : "15T22:00");
    const note = { ...sample(stage), slug: "us-ppi-test", intro: "WiseInvest" };
    assert.equal(bodyLength(note), 900);
    assert.equal(append(calendar, [], [note], time).length, 1);
    note.sections[0].paragraphs = ["甲".repeat(299), "| 数据 |", "[中文链接](https://example.org)"];
    assert.equal(bodyLength(note), 899);
    assert.throws(() => append(calendar, [], [note], time), /900/);
  }
});

test("cover, first and second charts retain their own dataset and dimensions", async t => {
  const dir = await mkdtemp(join(tmpdir(), "wise-daily-artwork-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const url = pathToFileURL(dir + "/");
  const note = sample("preview");
  const files = artworkFiles([note, sample("result"), sample("reaction"), sample("review")]);
  assert.deepEqual(files.map(f => f.kind), ["cover","chart","chart-2","cover","chart","chart-2"]);
  assert.equal(files[5].name, note.slug + "-result-chart-2.webp");
  assert.equal(await ensureArtwork([note], true, url), 3);
  assert.equal(await ensureArtwork([note], false, url), 3);
  const first = await readFile(join(dir, files[1].name));
  const second = await readFile(join(dir, files[2].name));
  assert.equal((await sharp(first).metadata()).height, 246 + 96*note.visual.rows.length);
  assert.equal((await sharp(second).metadata()).height, 246 + 96*note.secondVisual.rows.length);
  for (const key of ["visual","secondVisual"]) {
    const changed = { ...note, [key]: { ...note[key], rows: [...note[key].rows].reverse() } };
    await assert.rejects(ensureArtwork([changed], false, url), /数据不一致/);
  }
  await writeFile(join(dir, files[2].name), first);
  await assert.rejects(ensureArtwork([note], false, url), /chart-2/);
});

test("a new high-impact release on a covered day is picked up from the weekly calendar", () => {
  const retail = { ...ppi, title:"美国11月零售销售", date:"2026-12-16" };
  const now = timestamp("15T21:35");
  const local = [{ ...retail, title:"其他数据", impact:"medium" }];
  assert.equal(monitor(local, [], now, [retail]).pendingCalendar[0].event, retail.title);
  assert.deepEqual(watch([retail], [], now).map(n=>n.stage), ["preview"]);
  assert.equal(watch([retail], [], timestamp("16T21:35"))[0].stage, "result");
});
