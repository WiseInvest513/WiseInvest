import test from "node:test";
import assert from "node:assert/strict";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

let snapshot, macro;
const load = createTsLoader({
  "./automation/store": { currentSchedule: async() => snapshot },
  "./ticks": { ticks: async path => {
    if (path === "/api/market/macro" && macro) return macro;
    throw new Error("offline");
  } },
});
const { providers, eastern, parseOfficial, refreshOfficial } = load("lib/mcp/automation/official.ts");
const { observation, tracking, topicOf } = load("lib/mcp/event-track.ts");
const { search } = load("lib/mcp/research.ts");
const today = "2026-12-28";
const at = (t, time = today + "T14:00:00Z") => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse(time) });
  snapshot = undefined;
  macro = undefined;
};
const byKey = key => providers(today).find(p => p.key === key);
const bls = (day = "13") => "BEGIN:VEVENT\r\nSUMMARY:Consumer Price Index\r\nDTSTART;TZID=America/New_York:202701" + day + "T083000\r\nEND:VEVENT";
const ny = '<div>January 2027</div><td>14 <a href="/">Consumer Price Index</a><br/>(08:30)</td>';
const claims = { title: "美国初请失业金人数", date: "2026-12-17", at: "2026-12-17T13:30:00Z", fetched_at: "2026-12-17T14:00:00Z",
  basis_status: "identified", actual: { value: 181, unit: "K" }, consensus: { value: 195, unit: "K" },
  consensus_timing: "pre_release", consensus_recorded_at: "2026-12-13T12:10:00Z" };

test("publisher clocks handle winter, summer, DST gaps and ambiguous hours", () => {
  assert.equal(eastern("2027-01-13", 8, 30), "2027-01-13T13:30:00.000Z");
  assert.equal(eastern("2027-07-13", 8, 30), "2027-07-13T12:30:00.000Z");
  assert.equal(eastern("2027-03-14", 2, 30), undefined);
  assert.equal(eastern("2027-11-07", 1, 30), undefined);
});

test("cross-year calendar parses only publisher dates, skips cancelled releases", () => {
  const bea = '<h3>Year 2027</h3><tr><td>January 28 8:30 AM</td><td>Gross Domestic Product, 4th Quarter and Year 2026</td></tr><tr><td>January 28 8:30 AM</td><td>Personal Income and Outlays</td></tr>';
  assert.deepEqual(parseOfficial(byKey("bea-next"), bea, today).map(e => e.date), ["2027-01-28", "2027-01-28"]);
  const data = bls() + "\n" + bls("14").replace("SUMMARY", "STATUS:CANCELLED\nSUMMARY");
  assert.deepEqual(parseOfficial(byKey("bls"), data, today).map(e => e.date), ["2027-01-13"]);
  assert.throws(() => parseOfficial(byKey("ny-2027-01"), ny.replace("January", "February"), today));
  assert.throws(() => parseOfficial(byKey("bls"), "<html>please sign in</html>", today));
});

test("source conflict, partial failure, age limit and recovery retain real check dates", async() => {
  const failed = async() => { throw Error("timeout") };
  const first = await refreshOfficial(today, undefined, async p => p.key === "bls" ? bls() : p.key === "ny-2027-01" ? ny : failed());
  assert.equal(first.sources.find(p => p.key === "ny-2027-01").state, "conflict");
  assert.equal(first.snapshot.releases[0].date, "2027-01-13");
  const second = await refreshOfficial("2026-12-29", first.snapshot, failed);
  assert.equal(second.snapshot.releases[0].checkedOn, today);
  assert.equal(second.sources[0].state, "retained");
  assert.equal((await refreshOfficial("2027-01-05", second.snapshot, failed)).snapshot.releases.length, 0);
  const fixed = await refreshOfficial("2026-12-30", second.snapshot, async p => p.key === "bls" ? bls("14") : failed());
  assert.deepEqual(fixed.snapshot.releases.map(e => e.date), ["2027-01-14"]);
});

test("late estimates, ambiguous variants, future values and unit mismatch cannot create surprises", t => {
  at(t);
  assert.equal(observation(claims).comparison, "低于预期");
  assert.equal(observation({ ...claims, consensus_recorded_at: claims.at }).forecast, undefined);
  assert.equal(observation({ ...claims, actual: { value: 181, unit: "M" } }).comparison, undefined);
  assert.equal(observation({ ...claims, variants: [{}] }), undefined);
  assert.equal(observation({ ...claims, basis_status: "unknown" }), undefined);
  assert.equal(observation({ ...claims, at: "2027-01-01T13:30:00Z" }).actual, undefined);
  assert.equal(observation({ ...claims, fetched_at: "2027-01-01T13:30:00Z" }), undefined);
  assert.equal(observation({ ...claims, fetched_at: "2026-12-17T13:20:00Z" }).actual, undefined);
});

test("past preview is historical only and future or premature results are hidden", () => {
  const notes = [{ stage: "公布前瞻", recordedAt: "2026-12-17T10:00:00Z" }, { stage: "公布结果", recordedAt: "2026-12-17T12:00:00Z" },
    { stage: "公布结果", recordedAt: "2026-12-17T13:32:00Z" }];
  const state = time => tracking("2026-12-17", "21:30", notes, [], Date.parse("2026-12-17T" + time + ":00Z"));
  assert.equal(state("13:29").stage, "公布前瞻");
  assert.equal(state("13:31").stage, "等待核实");
  assert.equal(state("13:31").latest, undefined);
  assert.equal(state("13:33").stage, "公布结果");
  assert.equal(state("13:33").timeline.length, 2);
});

test("real PPI edition recovers all four stages without leaking later entries", async t => {
  at(t, "2026-12-15T13:31:00Z");
  const query = "2026-12-15 PPI公布后市场反应和收盘复盘";
  const past = await search.run({ query });
  assert.equal(past.data.events[0].track.stage, "等待核实");
  assert.doesNotMatch(past.summary, /净上行|日收盘/);
  t.mock.timers.tick(24 * 3600000);
  const result = await search.run({ query });
  assert.deepEqual(result.data.events[0].track.timeline.map(e => e.stage), ["公布前瞻", "公布结果", "市场反应", "收盘复盘"]);
  assert.ok(result.sources.some(s => s.url.endsWith("/daily/us-ppi-2026-11")));
});

test("event library exposes structured definitions and keeps revisions separate from forecasts", async t => {
  at(t);
  const list = (await search.run({ kind: "event" })).data.events;
  assert.ok(list.length >= 30);
  for (const { read, id, name } of list) {
    const { data } = await search.run(read);
    assert.equal(data.id, id);
    assert.ok(data.lesson.watch && data.lesson.impact && data.lesson.meaning);
    assert.equal(topicOf(name), id, name);
  }
  macro = { status: "ok", data: { events: [], releases: [claims] } };
  const result = await search.run({ kind: "event", query: "2026-12-17 初请" });
  assert.match(result.summary, /18\.1万.*19\.5万.*低于预期/);
  macro.status = "stale";
  assert.doesNotMatch((await search.run({ kind: "event", query: "2026-12-17 初请" })).summary, /18\.1万/);
});

test("revised official date wins before filtering, cached schedule expires", async t => {
  at(t);
  const releases = parseOfficial(byKey("bls"), bls("14"), today);
  snapshot = { version: 1, releases, refreshed: today };
  const lookup = async day => (await search.run({ query: "2027-01-" + day + " CPI公布结果" })).data.events;
  assert.equal((await lookup("13")).length, 0);
  assert.equal((await lookup("14"))[0].time, "21:30");
  t.mock.timers.tick(8 * 86400000);
  assert.equal((await lookup("14")).length, 0);
  assert.ok((await lookup("13"))[0].needsCheck);
});

test("offline inspection reports gaps but still checks local links", async t => {
  at(t);
  const { inspect } = load("lib/mcp/automation/run.ts");
  const { stats, issues } = await inspect(today, { version: 1, refreshed: today, releases: [] }, async links => ({ attempted: links.size, failures: ["/example"] }));
  assert.ok(stats.localEvents > 0 && stats.checkedLinks > 0);
  assert.ok(issues.some(e => e.includes("暂无") || e.includes("不可用")));
  assert.ok(issues.some(e => e.includes("/example")));
});

test("protected local daily route rejects unauthorized calls, coalesces runs and flags late heartbeat", async t => {
  at(t);
  let runs = 0;
  const report = { status: "ok", finished: "2026-12-28T14:00:00Z" };
  const { GET } = createTsLoader({
    "@/lib/mcp/automation/run": { runDaily: async() => { runs++; return report } },
    "@/lib/mcp/automation/store": { readState: async() => ({ report, history: [] }) },
  })("app/api/cron/mcp/route.ts");
  const original = process.env;
  process.env = { ...original, NODE_ENV: "test", VERCEL_ENV: "", CRON_SECRET: "test-only", MCP_AUTOMATION_LOCAL: "" };
  try {
    const read = (path = "", auth = "test-only") => GET(new Request("http://localhost/api/cron/mcp" + path, { headers: { authorization: "Bearer " + auth } }));
    assert.equal((await read()).status, 503);
    process.env.MCP_AUTOMATION_LOCAL = "1";
    assert.equal((await read("", "wrong")).status, 401);
    await Promise.all([read(), read()]);
    assert.equal(runs, 1);
    assert.equal((await read("?report=1")).status, 200);
    t.mock.timers.tick(37 * 3600000);
    assert.equal((await read("?report=1")).status, 503);
    assert.equal(runs, 1);
  } finally { process.env = original }
});

test("only one daily schedule, separate from request headers", () => {
  const config = load("vercel.json");
  assert.deepEqual(config.crons.filter(c => c.path === "/api/cron/mcp"), [{ path: "/api/cron/mcp", schedule: "17 22 * * *" }]);
  assert.ok(config.headers.every(h => !h.crons && Array.isArray(h.headers)));
});

test("the production store publishes daily state atomically, with bounded history and no local fallback", async() => {
  const original = process.env;
  process.env = { NODE_ENV: "production", VERCEL_ENV: "production", MCP_AUTOMATION_LOCAL: "1" };
  const writes = [];
  const store = createTsLoader({ "@upstash/redis": { Redis: class {
    async eval(...args) { writes.push(args); return 1; }
  } } })("lib/mcp/automation/store.ts");
  try {
    const report = { started: "2026-12-28T14:00:00Z", status: "ok", issues: [] };
    const snap = { version: 1, refreshed: today, releases: [] };
    await assert.rejects(store.saveState(snap, report), /storage unavailable/);
    process.env.KV_REST_API_URL = "https://example.invalid";
    process.env.KV_REST_API_TOKEN = "test-only";
    await store.saveState(snap, report, { history: Array(32).fill(report) });
    const [script, keys, [started, body]] = writes[0];
    assert.equal(keys.length, 1);
    assert.equal(started, report.started);
    assert.match(script, /report.started >= ARGV/);
    assert.equal(JSON.parse(body).history.length, 30);
    assert.deepEqual(JSON.parse(body).snapshot, snap);
    assert.doesNotMatch(body, /test-only/);
  } finally { process.env = original }
});

test("a successful calendar with zero matching events clears old entries instead of refreshing ghosts", async() => {
  const releases = parseOfficial(byKey("bls"), bls(), today);
  const result = await refreshOfficial("2026-12-29", { version: 1, refreshed: today, releases }, async p => {
    if (p.key === "bls") return bls().replace("202701", "202703");
    throw new Error("sensitive upstream details");
  });
  assert.equal(result.sources[0].state, "empty");
  assert.deepEqual(result.snapshot.releases, []);
  assert.doesNotMatch(JSON.stringify(result), /sensitive/);
});

test("US dates close to midnight are kept across month changes and assigned to Beijing time", async t => {
  at(t);
  assert.ok(providers("2027-01-02").some(p => p.key === "fed-2026-12"));
  const events = parseOfficial(byKey("fed-2026-12"), '<div>December 2026</div><h4>FOMC Meetings</h4><div class="panel-unstyled">2:00 p.m. FOMC Minutes 30</div>', today);
  snapshot = { version: 1, refreshed: today, releases: events };
  const result = await search.run({ kind: "event", query: "2026-12-31 美联储会议纪要" });
  assert.equal(result.data.events.length, 1);
  assert.equal(result.data.events[0].time, "03:00");
  assert.ok(result.sources.some(v => v.url === events[0].url));
});

test("general search keeps company, other country and multi-indicator questions",()=>{
  const {eventIntent}=load("lib/mcp/event-query.ts");
  for(const query of ["英伟达财报公布了吗","日本 CPI 是什么","CPI 和 PPI 是什么","本周非农什么时候公布"]) assert.equal(eventIntent(query),false);
  for(const query of ["美国 CPI 是什么","下次非农什么时候公布","2026-12-15 PPI公布后市场反应和收盘复盘"]) assert.equal(eventIntent(query),true);
});

test("CPI example is hypothetical, time questions lead with the next scheduled release", async t => {
  at(t);
  const cpi = await search.run({query:"CPI 是什么？"});
  assert.match(cpi.data.lesson.example, /假设.*3,000.*3,090.*3%/);
  assert.ok(cpi.summary.indexOf(cpi.data.lesson.example) < cpi.summary.indexOf("核心 CPI"));
  assert.doesNotMatch(cpi.summary, /等待核实/);
  const jobs = await search.run({query:"下次非农什么时候公布？"});
  assert.match(jobs.data.overview, /^\*\*2027-01-08（周五）21:30（北京时间）\*\*.*美国非农就业报告/);
  assert.ok(jobs.summary.startsWith(jobs.data.overview));
  assert.equal(jobs.summary.split("2027-01-08").length, 2);
  assert.doesNotMatch(jobs.summary, /3,090/);
  t.mock.timers.tick(8*86400000);
  const stale = await search.run({query:"下次非农什么时候公布？"});
  assert.match(stale.data.overview, /待复核/);
  assert.doesNotMatch(stale.data.overview, /将公布/);
  t.mock.timers.tick(35*86400000);
  const missing = await search.run({query:"下次非农什么时候公布？"});
  assert.match(missing.summary, /^未来 30 天内暂未查到下次公布时间。/);
});

test("review lead uses only visible notes and their own chart, never an anticipated close", async t => {
  at(t,"2026-12-15T14:00:00Z");
  const query = "2026-12-15 PPI公布后市场反应和收盘复盘";
  const before = await search.run({query});
  assert.equal(before.data.overview, undefined);
  assert.doesNotMatch(before.summary,/标普 500 高开|先看结论/);
  t.mock.timers.tick(24*3600000);
  const after = await search.run({query});
  assert.ok(after.summary.startsWith(after.data.overview));
  assert.match(after.data.overview,/PPI 比上月下跌 0\.1%.*商品价格下跌 1\.4%.*服务价格上涨 0\.5%.*两年期美债收益率低于盘前水平.*标普 500 高开.*收跌/);
  assert.doesNotMatch(after.data.overview,/导致|引发/);
  const {getStoryBySlug} = load("lib/market-notes.ts");
  const chart = getStoryBySlug("us-ppi-2026-11").entries.find(n=>n.stage==="result").visual;
  const old = chart.unit;
  try {
    chart.unit = "百分点";
    assert.doesNotMatch((await search.run({query})).data.overview,/0\.1%|1\.4%|0\.5%/);
  } finally { chart.unit = old; }
});

test("gold and bitcoin watch points change with the selected event",async t=>{
  at(t);
  const week = await search.run({query:"本周有没有什么大事件，需要注意什么？"});
  const next = await search.run({query:"下周有没有什么大事件，需要注意什么？"});
  for (const asset of ["黄金","比特币"]) {
    const exposure = r => r.data.brief.assets.find(([label])=>label===asset)[1];
    assert.match(exposure(week),/纪要/);
    assert.match(exposure(next),/岗位|就业|工资|招聘/);
    assert.notEqual(exposure(week),exposure(next));
    assert.ok(week.summary.includes(exposure(week)) && next.summary.includes(exposure(next)));
  }
});

test("production PostgreSQL initializes only on the job, isolates writes and reads back safe check totals", async () => {
  const original = process.env;
  process.env = { NODE_ENV: "production", VERCEL_ENV: "production", DATABASE_URL: "postgresql://example.invalid" };
  const statements = [];
  let payload;
  class Pool {
    on() {}
    async query(sql, params) {
      statements.push(sql);
      if (sql.startsWith("SELECT") && !payload) throw Object.assign(Error("not initialized"), {code:"42P01"});
      if (sql.startsWith("INSERT")) payload = JSON.parse(params[1]);
      return { rows: [{payload}] };
    }
  }
  try {
    const store = createTsLoader({pg:{Pool}})("lib/mcp/automation/store.ts");
    assert.equal(await store.readState(), undefined);
    assert.equal(statements.length, 1);
    const report = { started:"2026-12-28T14:00:00Z", finished:"2026-12-28T14:00:05Z", status:"degraded",
      stats:{official:12,checkedLinks:8}, issues:["sensitive details"] };
    await store.saveState({version:1,refreshed:today,releases:[]},report);
    assert.match(statements[3], /WHERE current_run.started < EXCLUDED.started/);
    assert.ok(statements.every(sql=>sql.includes("wise_mcp")));
    assert.deepEqual((await store.readState()).report,report);
    const publicData = await store.currentSchedule();
    assert.deepEqual(publicData.lastCheck,{finished:report.finished,status:report.status,official:12,checkedLinks:8});
    assert.doesNotMatch(JSON.stringify(publicData),/sensitive/);
  } finally { process.env = original; }
});
