import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const load = createTsLoader({ "./wealth-browser": { WealthBrowser: () => null } });
const { siteConfig } = load("lib/config.ts");
const { WealthPage } = load("app/wealth/wealth-page.tsx");
const { wealthProjects } = load("lib/wealth-methods.ts");
const { wealthHref, selectWealthItems, wealthStatus } = load("lib/wealth.ts");
const sitemap = load("app/sitemap.ts").default().map(entry => entry.url);
const robots = load("app/robots.ts").default();
const routes = [
  ["methods", "/wealth", "财富中心"],
  ["mindset", "/wealth/mindset", "财富思维"],
];

test("both landing pages and each individual activity have a unique, crawlable sitemap URL", () => {
  const entries = sitemap.filter(url => new URL(url).pathname.startsWith("/wealth"));
  const paths = [...routes.map(([, path]) => path), ...wealthProjects.map(wealthHref)];
  assert.equal(new Set(paths).size, paths.length);
  assert.deepEqual(entries.sort(), paths.map(path => siteConfig.url(path)).sort());
  for (const [, path] of routes) {
    for (const rule of robots.rules.filter(rule => rule.userAgent === "*")) {
      assert.ok(!rule.disallow.some(prefix => path.startsWith(prefix)));
    }
  }
});

for (const [section, path, label] of routes) {
  const { generateMetadata } = load("app" + path + "/page.tsx");
  const url = siteConfig.url(path);
  test(label + " has matching metadata, breadcrumbs and public, unexpired links", async () => {
    const searchParams = Promise.resolve({});
    const meta = await generateMetadata({ searchParams });
    assert.ok(meta.title.includes(label) && meta.description && meta.keywords.includes(label));
    assert.equal(meta.alternates.canonical, url);
    assert.equal(meta.openGraph.url, url);
    assert.equal(meta.twitter.description, meta.description);
    assert.deepEqual(meta.robots, { index: true, follow: true });
    const [script, listing] = (await WealthPage({ section, searchParams })).props.children;
    const schema = JSON.parse(script.props.dangerouslySetInnerHTML.__html);
    assert.equal(schema["@type"], "CollectionPage");
    assert.equal(schema.url, url);
    assert.equal(schema.breadcrumb.itemListElement.at(-1).item, url);
    const { items, now } = listing.props;
    const visible = selectWealthItems(items, "", "", now).filter(item => wealthStatus(item, now) !== "ended");
    assert.equal(schema.mainEntity.numberOfItems, visible.length);
    assert.deepEqual(schema.mainEntity.itemListElement.map(entry => entry.url),
      visible.map(item => new URL(wealthHref(item), siteConfig.baseUrl).href));
  });

  test(label + " keeps queries out of the index without blocking their links", async () => {
    for (const params of [{ q: "海妖" }, { topic: "broker" }, { q: ["a", "b"] }, { topic: "" }, { sort: "new" }, { term: "long" }]) {
      const searchParams = Promise.resolve(params);
      const meta = await generateMetadata({ searchParams });
      assert.deepEqual(meta.robots, { index: false, follow: true });
      assert.equal(meta.alternates.canonical, url);
      const page = await WealthPage({ section, searchParams });
      assert.equal(page.props.children[0], false);
    }
  });
}
