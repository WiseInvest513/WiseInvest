import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

const read = file => fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
function load(file, deps = {}) {
  const { outputText } = ts.transpileModule(read(file), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const exports = {};
  new Function("exports", "require", outputText)(exports, name => {
    assert.ok(name in deps, name);
    return deps[name];
  });
  return exports;
}
const { products, journeys } = load("app/roadmap/fund-flow/network.ts");
const menu = load("lib/fund-flow-menu.ts");
const uid = load("lib/article-uid.ts");
const registry = JSON.parse(read("lib/article-url-registry.json"));
const routes = load("lib/article-routes.ts", {
  "./article-url-registry.json": { default: registry }, "./article-uid": uid,
});
const access = load("lib/content-access.ts", {
  "./article-routes": routes,
  "@/lib/content-access-rules": load("lib/content-access-rules.ts", { "@/lib/article-uid": uid }),
});

test("every map is reachable from the picker and uses existing guides and product marks", () => {
  assert.deepEqual(Object.keys(journeys), menu.fundRoutes.map(row => row.id));
  const allProducts = new Set();
  for (const [id, scene] of Object.entries(journeys)) {
    const nodes = new Map();
    for (const [index, [, column]] of scene.columns.entries()) {
      for (const key of Object.keys(column)) {
        assert.ok(products[key] && !nodes.has(key), key);
        nodes.set(key, index);
        allProducts.add(key);
        const { icon } = products[key];
        if (icon) assert.ok(fs.existsSync(new URL("../public" + icon, import.meta.url)), icon);
        assert.ok(scene.legs.some(l => l.from === key || l.to === key), key);
      }
    }
    const keys = new Set();
    for (const item of scene.legs) {
      const key = item.from + "-" + item.to;
      assert.ok(!keys.has(key) && nodes.get(item.from) < nodes.get(item.to), key);
      keys.add(key);
      const url = new URL(menu.fundHref(id, key), "https://www.wise-invest.org");
      assert.equal(menu.fundSelection(url.searchParams).id, id);
      assert.equal(url.searchParams.get("leg"), key);
      assert.ok(registry[item.article], item.article);
      assert.equal(routes.getArticleIdByPath(routes.getArticleRoute({ id: item.article })), item.article);
      if (item.kind === "official" || item.kind === "blocked") assert.match(item.source[1], /^https:\/\//);
    }
  }
  assert.deepEqual([...allProducts].sort(), Object.keys(products).sort());
});

test("the preview keeps the query string and only the new public map is exempt", () => {
  const { GET } = load("app/dev/preview/fund-flow/route.ts", { "@/lib/fund-flow-menu": menu });
  const search = "?route=connect&direction=back&x=1&x=2";
  const res = GET({ nextUrl: { search } });
  assert.equal(res.status, 308);
  assert.equal(res.headers.get("location"), "/roadmap/fund-flow" + search);
  assert.equal(menu.fundSelection(new URLSearchParams(search)).id, "checklist");
  for (const entry of menu.fundMenu) assert.equal(access.requiresLoginForContent(menu.fundHref(entry.id)), false);
  assert.equal(access.requiresLoginForContent("/roadmap?route=traditional-us-stocks"), true);
  assert.equal(access.requiresLoginForContent("/roadmap/member-route"), true);
  assert.equal(access.requiresLoginForContent("/roadmap"), false);
});

test("examples, missing receipts and expressly restricted transfers stay distinct", () => {
  const find = (from, to) => Object.values(journeys).flatMap(s => s.legs).find(l => l.from === from && l.to === to);
  assert.equal(find("hsbc", "kraken").kind, "pending");
  assert.equal(find("wise", "kraken").kind, "blocked");
  assert.equal(find("ifast", "kraken"), undefined);
  assert.equal(find("kraken", "ifast").kind, "guide");
  assert.equal(find("ifast", "receivedEUR").kind, "pending");
  assert.equal(find("binance", "kraken").kind, "record");
  assert.equal(find("fiat", "ibkr").article, "safepal-za-ibkr-funding");
  assert.equal(find("fiat", "ccb").article, "safepal-bank-remittance");
  assert.equal(find("okx", "bitget").kind, "guide");
});
