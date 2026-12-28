import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { resolveWiseTicks } from "../scripts/lib/mcp-wiseticks.mjs";

test("sync uses a single complete source and never silently replaces an explicit choice", t => {
  const parent = mkdtempSync(join(tmpdir(), "wise-ticks-source-"));
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const incomplete = join(parent, "ewxtf");
  const source = join(parent, "WiseTicks-Review");
  mkdirSync(incomplete);
  for (const file of [
    "stocks-preview/industry-catalog.json", "stocks-preview/taxonomy.json",
    "stocks-preview/data/quotes.json", "stocks-preview/data/news.json",
    "stocks-preview/stock-model.js", "stocks-preview/company-catalog.js",
    "src/learn/learning-index-model.js", "src/learn/learning-hub.js",
  ]) {
    const target = join(source, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, "");
  }
  const holders = "public/hold/data/index.json";
  for (const dir of [incomplete, source]) mkdirSync(dirname(join(dir, holders)), { recursive: true });
  writeFileSync(join(incomplete, holders), "{}");
  assert.throws(() => resolveWiseTicks(parent, ""), /WISE_TICKS_ROOT/);
  writeFileSync(join(source, holders), "{}");
  const expected = pathToFileURL(realpathSync(source) + "/").href;
  assert.equal(resolveWiseTicks(parent, "").href, expected);
  assert.throws(() => resolveWiseTicks(parent, incomplete), /WISE_TICKS_ROOT/);
  symlinkSync(source, join(parent, "WiseTicks"), "junction");
  assert.equal(resolveWiseTicks(parent, join(parent, "WiseTicks")).href, expected);
});
