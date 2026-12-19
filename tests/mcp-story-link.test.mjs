import test from "node:test";
import assert from "node:assert/strict";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const load = createTsLoader({ "./ticks": { ticks: async () => { throw Error("offline"); } } });
const { calendar } = load("lib/mcp/sources.ts");
const { search } = load("lib/mcp/research.ts");
const { library } = load("lib/mcp/library.ts");

test("calendar read opens the exact published story even when two events share a day", async () => {
  const { data } = await calendar.run({ from: "2026-12-15", to: "2026-12-15", kind: "notes" });
  const events = data.beijing.events;
  const ppi = events.find(event => event.title.includes("PPI"));
  const oracle = events.find(event => event.title.includes("ORCL"));
  assert.equal(ppi.url, oracle.url);
  assert.deepEqual(ppi.read, { storyId: "us-ppi-2026-11" });
  assert.deepEqual(oracle.read, { storyId: "oracle-fy2027-q2" });
  for (const event of [ppi, oracle]) {
    const { data: story } = await search.run(event.read);
    assert.equal(story.storyId, event.read.storyId);
    assert.deepEqual(story.entries.map(e => e.title), event.notes.map(n => n.title));
    for (const note of event.notes) {
      assert.equal(note.url, story.url);
      assert.deepEqual(note.read, event.read);
    }
  }
});

test("calendar day URLs do not create a read parameter for events without published stories", async () => {
  const args = { from: "2026-11-18", to: "2026-11-18", query: "NVDA" };
  const { data } = await calendar.run(args);
  const [event] = data.beijing.events;
  assert.match(event.url, /\/daily\/nvidia-earnings-2026-11-18$/);
  assert.equal(event.read, undefined);
  assert.equal(event.notes, undefined);
  assert.equal((await calendar.run({ ...args, kind: "notes" })).data.beijing.total, 0);
});

test("Delta's full name and short name find the same interviews without rewriting excerpts", async () => {
  for (const query of ["达美航空", "达美"]) {
    const { data } = await library.run({ author: "buffett", query, limit: 2 });
    const interview = data.results.find(r => r.year === 2017);
    assert.ok(interview, "2017 interview only uses the short name");
    assert.match(interview.excerpt, /达美、西南、联合大陆航空/);
    assert.ok(data.results.some(r => r.year === 2020 && r.excerpt.includes("达美航空")));
    const { data: filtered } = await library.run({ author: "buffett", query, year: 2017 });
    assert.deepEqual(filtered.results.map(r => r.read), [interview.read]);
    assert.equal((await library.run(interview.read)).data.documentId, interview.read.documentId);
    const all = await library.run({ query, limit: 20 });
    assert.ok(all.data.results.every(r => !r.excerpt?.includes("到达美洲")));
    const answer = await search.run({ query: "巴菲特以前怎么看" + query + "？" });
    const archive = answer.data.evidence.find(e => e.request.name === "search_wealth_library");
    assert.ok(archive.data.results.some(r => r.read.documentId === interview.read.documentId));
  }
});
