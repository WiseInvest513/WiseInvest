import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("weekly re-import keeps a shared daily URL when the lead event or its ordering changes", t => {
  const dir = mkdtempSync(join(tmpdir(), "wise-calendar-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const target = join(dir, "events.json");
  const incoming = join(dir, "week.json");
  const run = (...args) => execFileSync(process.execPath, ["scripts/calendar-events.mjs", ...args], {
    stdio: "pipe",
    encoding: "utf8", env: { ...process.env, CALENDAR_EVENTS_PATH: target },
  });
  const read = () => JSON.parse(readFileSync(target, "utf8"));
  writeFileSync(target, "[]");
  const save = events => writeFileSync(incoming, JSON.stringify({
    schemaVersion: 1, generatedAt: "2026-12-13T08:00:00Z", timezone: "Asia/Shanghai",
    range: { start: "2026-12-14", end: "2026-12-20" }, events,
  }));
  const event = { date: "2026-12-15", time: "21:30", category: "经济数据", impact: "high",
    title: "美国11月PPI", description: "关注核心数据" };
  save([{ ...event, dailyTopic: "us-ppi" }, { ...event, date: "2026-12-16", title: "美国零售销售" }]);
  const preview = JSON.parse(run("import", incoming));
  assert.deepEqual(read(), []);
  assert.equal(preview.dailyTopics[0].topic, "us-ppi");
  assert.match(preview.dailyTopics[1].topic, /retail-sales/);
  run("import", incoming, "--write");
  const earlier = { ...event, time: "08:00", title: "美联储讲话", category: "宏观" };
  save([{ ...event, dailyTopic: "us-ppi-revised" }, earlier]);
  assert.deepEqual(JSON.parse(run("import", incoming)).removedDates, ["2026-12-16"]);
  run("import", incoming, "--write");
  assert.deepEqual(read(), [{ ...earlier, dailyTopic: "us-ppi" }, event]);
  run("validate");
  save([{ ...event, dailyTopic: "us/ppi" }]);
  assert.throws(() => run("import", incoming, "--write"), /dailyTopic/);
  save([{ ...event, dailyTopic: "us-ppi" }, { ...earlier, dailyTopic: "fed" }]);
  assert.throws(() => run("import", incoming, "--write"), /只能设置一个日报主题/);
  assert.equal(read()[0].dailyTopic, "us-ppi");
});
