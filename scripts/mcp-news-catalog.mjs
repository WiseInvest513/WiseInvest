// Run locally next to the WiseTicks checkout after its US headline snapshot
// changes. Import the same model as StocksPreview, not its sample articles.
import { registerHooks } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { resolveWiseTicks } from "./lib/mcp-wiseticks.mjs";

const directory = new URL("stocks-preview/", resolveWiseTicks());
const destination = new URL("../lib/mcp/news-catalog.json", import.meta.url);
// Vite permits bare JSON imports. Node 22 requires type=json for the same files.
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    const result = nextResolve(specifier, context);
    if (result.url.startsWith(directory.href) && result.url.endsWith(".json")) {
      return { ...result, importAttributes: { type: "json" } };
    }
    return result;
  },
});
const { PUBLIC_NEWS, NEWS_FETCHED_AT } = await import(new URL("stock-model.js", directory)).finally(() => hooks.deregister());
const fetched = Date.parse(NEWS_FETCHED_AT);
assert.ok(Number.isFinite(fetched) && fetched <= Date.now() + 60000, "Check US headline timestamp");
assert.ok(PUBLIC_NEWS.length > 0 && PUBLIC_NEWS.length <= 250, "Check US headline collection");
const items = PUBLIC_NEWS.map(({ title, titleZh, symbols, url, publishedAt, source, channel, datePrecision }) => {
  const link = new URL(url);
  assert.ok(link.protocol === "https:" && !link.username && !link.password && !link.port, "Check US headline link");
  assert.ok(title && source && channel && Array.isArray(symbols) && Date.parse(publishedAt) <= fetched, "Check US headline fields");
  return { title, titleZh, symbols, url, publishedAt, datePrecision, source, channel };
});
const output = JSON.stringify({ fetchedAt: NEWS_FETCHED_AT, items }, null, 2) + "\n";
if (process.argv.includes("--check")) {
  assert.ok(output === readFileSync(destination, "utf8"), "Refresh WiseTicks headlines with node scripts/mcp-news-catalog.mjs");
} else {
  writeFileSync(destination, output);
}
console.log("WiseTicks PUBLIC_NEWS", items.length, NEWS_FETCHED_AT);
if (Date.now() - fetched > 86400000) {
  console.warn("美股快讯源快照已超过 24 小时。目录一致只说明与源文件相同，不能作为实时快讯。");
}
