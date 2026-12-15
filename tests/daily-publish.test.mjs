import assert from "node:assert/strict";
import test from "node:test";
import { dailyFiles, verifyDailyStatus } from "../scripts/daily-publish.mjs";

const notes = "lib/market-notes.json";
const preview = { date: "2026-12-16", event: "美国11月零售销售", stage: "preview", slug: "us-retail-2026-11" };
const result = { date: preview.date, event: preview.event, stage: "result" };
const assets = (slug, stage) => ["cover", "chart", "chart-2"].map(kind => `public/images/daily/${slug}-${stage}-${kind}.webp`);

test("unchanged JSON with reordered keys is a no-op, old notes cannot be edited or dropped", () => {
  const original = [preview, result];
  assert.deepEqual(dailyFiles(original, [preview, { stage: "result", ...result }]), []);
  verifyDailyStatus([], []);
  verifyDailyStatus([], [" M " + notes]);
  assert.throws(() => dailyFiles(original, [preview]));
  assert.throws(() => dailyFiles(original, [result, preview]));
  assert.throws(() => dailyFiles(original, [{ ...preview, title: "替换" }, result]));
  assert.throws(() => dailyFiles(original, [...original, result]));
});

test("only newly appended lead stages add assets, resolved by date and event", () => {
  const other = { ...preview, event: "其他事件", slug: "other" };
  const prior = { ...preview, date: "2026-11-16", slug: "prior" };
  const before = [other, prior, preview];
  assert.deepEqual(dailyFiles(before, [...before, result]), [notes, ...assets(preview.slug, "result")]);
  assert.deepEqual(dailyFiles([], [preview, result]), [notes, ...assets(preview.slug, "preview"), ...assets(preview.slug, "result")]);
  assert.deepEqual(dailyFiles([], [{ ...result, slug: "first" }]), [notes, ...assets("first", "result")]);
  const reactions = ["reaction", "review"].map(stage => ({ ...result, stage }));
  assert.deepEqual(dailyFiles([preview, result], [preview, result, ...reactions]), [notes]);
});

test("unsafe, missing, reassigned or colliding slugs cannot select files", () => {
  for (const slug of ["../other", "a/b", "*", "", undefined]) {
    assert.throws(() => dailyFiles([], [{ ...preview, slug }]));
  }
  assert.throws(() => dailyFiles([preview], [preview, { ...result, slug: "other" }]));
  assert.throws(() => dailyFiles([], [preview, { ...preview, event: "其他事件" }]));
  assert.throws(() => dailyFiles([], [{ ...preview, stage: "unrecognized" }]));
});

test("the only permitted status is unstaged notes plus exactly the new untracked images", () => {
  const files = dailyFiles([], [preview]);
  const [cover, chart, secondChart] = files.slice(1);
  const allowed = [" M " + notes, "?? " + cover, "?? " + chart, "?? " + secondChart];
  verifyDailyStatus(files, [...allowed].reverse());
  for (const bad of [
    allowed.slice(0, 3), ["M  " + notes, ...allowed.slice(1)],
    [...allowed, "?? unrelated"], [...allowed, "A  unexpected"],
    [allowed[0], " M " + cover, ...allowed.slice(2)], [...allowed, " M public/images/daily/older.webp"],
    [...allowed.slice(0, 3), " M " + secondChart],
  ]) assert.throws(() => verifyDailyStatus(files, bad));
});
