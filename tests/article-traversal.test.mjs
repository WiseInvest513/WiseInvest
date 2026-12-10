import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const compiled = ts.transpileModule(readFileSync(new URL("../lib/article-traversal.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const exports = {};
new Function("exports", compiled)(exports);
const { observeArticleTraversal } = exports;

function observe(previous, from, to, overrides = {}) {
  return observeArticleTraversal(previous, { viewportHeight: 500, height: 1_500, from, to, scrolled: true, time: 0, ...overrides });
}

test("the beginning, connected intermediate viewports and the end allow completion", () => {
  let traversal = observe(null, 0, 250, { scrolled: false, time: 100 });
  traversal = observe(traversal, 180, 680, { time: 500 });
  traversal = observe(traversal, 620, 1_120, { time: 950 });
  assert.equal(traversal.readyAt, null);
  traversal = observe(traversal, 1_000, 1_500, { time: 1_700 });
  assert.equal(traversal.readyAt, 2_100);
});

test("a direct entry at the end or a jump over unread material cannot complete", () => {
  assert.equal(observe(null, 1_000, 1_500), null);
  const beginning = observe(null, 0, 390);
  const jump = observe(beginning, 1_000, 1_500, { time: 3_000 });
  assert.deepEqual(jump, beginning);
  assert.equal(jump.readyAt, null);
});

test("content that fits in a viewport and frames without scroll do not count", () => {
  assert.equal(observe(null, 0, 320, { height: 320 }), null);
  const beginning = observe(null, 0, 300, { scrolled: false });
  const resize = observe(beginning, 0, 500, { scrolled: false });
  assert.deepEqual(resize, beginning);
});

test("a substantial body resize cannot credit positions from the old layout", () => {
  const beginning = observe(null, 0, 500);
  assert.equal(observe(beginning, 450, 950, { height: 1_900 }), null);
});

test("a small increase after reaching the old end still requires scrolling to the new end", () => {
  const top = observe(null, 0, 500);
  const middle = observe(observe(top, 400, 900), 800, 1_300);
  const end = observe(middle, 1_050, 1_500);
  assert.equal(end.readyAt, 2_000);
  const resized = observe(end, 1_050, 1_550, { height: 1_550, scrolled: false });
  assert.equal(resized.readyAt, null);
  assert.equal(observe(resized, 1_100, 1_550, { height: 1_550 }).readyAt, 2_000);
});
