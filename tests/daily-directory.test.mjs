import assert from "node:assert/strict";
import test from "node:test";
import { loadTsModule } from "./helpers/load-ts-module.mjs";

const { directory, parseFilters, queryString, pageSize } = loadTsModule("lib/daily-directory.ts");
const { marketStories, storyMarkdown } = loadTsModule("lib/market-notes.ts");
const { archivedReleases } = loadTsModule("lib/market-releases.ts");

test("search by company, ticker, tag, and indicator works independently of full text", () => {
  for (const q of ["ORCL","orcl", "oracle 甲骨文", "ＯＲＣＬ"]) {
    assert.ok(directory(marketStories, [], {q,category:"earnings",month:"2026-12"}).posts.some(s => s.slug === "oracle-fy2027-q2"));
  }
  const ppi = directory(marketStories, archivedReleases,{category:"data",tag:"PPI"});
  assert.ok(ppi.posts.some(s => s.slug === "us-ppi-2026-11"));
  assert.ok(ppi.history.some(h => h.date === "2026-11-13"));
  assert.equal(ppi.counts.earnings, directory(marketStories,archivedReleases,{category:"earnings"}).total);
  const empty = directory(marketStories,archivedReleases,{q:"no-match-g7xk",page:"60"});
  assert.equal(empty.total,0);
  assert.equal(empty.filters.page,1);
});

test("pagination across notes and dated releases has no gaps or duplicates", () => {
  const stories = Array.from({length:pageSize*4-2}, (_,i) => ({ ...marketStories[0],slug:"test-"+i }));
  const old = Array.from({length:pageSize*2+1}, (_,i) => ({ ...archivedReleases[0],title:"old-"+i }));
  const all = [...stories,...old];
  const actual = [];
  for (let page=1;page<=6;page++) {
    const part = directory(stories,old,{page:String(page)});
    assert.equal(part.pages,6);
    actual.push(...part.posts,...part.history);
  }
  assert.deepEqual(actual,all);
  assert.equal(new Set(actual).size,all.length);
  assert.equal(directory(stories,old,{page:"99"}).filters.page,6);
});

test("only directory fields survive the round trip, page and URL keys are constrained", () => {
  const q = {q:"标普 & 科技",category:"earnings",page:"3",tag:"Oracle 甲骨文",month:"2026-12"};
  const back = parseFilters({...q,redirect:"https://example.org"});
  assert.deepEqual(Object.fromEntries(new URLSearchParams(queryString(back))),q);
  assert.equal(queryString(parseFilters({page:"-2",q:["q"],category:"unknown",month:"2026-13"})),"");
});

test("lead stories have a single byline and two different inline charts without their cover", () => {
  for (const story of marketStories) {
    assert.equal(story.lead.author,"WiseInvest");
    const text = storyMarkdown(story.entries.slice(story.entries.indexOf(story.lead)),story.slug);
    const sources = Array.from(text.matchAll(/!\[.*?\]\((.+?)\)/g),m=>m[1]);
    assert.equal(sources.length,2);
    assert.equal(new Set(sources).size,2);
    assert.ok(sources.every(url=>url.startsWith("/images/daily/")&&!url.includes("cover")));
  }
});
