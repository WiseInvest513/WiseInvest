import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { createTsLoader, loadTsModule } from "./helpers/load-ts-module.mjs";

const read = file => fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
const load = createTsLoader({
  "next/link": ({ prefetch, ...props }) => createElement("a", props),
  "next/image": ({ unoptimized, ...props }) => createElement("img", props),
  "@/components/about-section-nav": { AboutSectionNav: () => null },
  "@/components/directory-intro": { DirectoryIntro: ({ title }) => createElement("h1", null, title) },
  "@/components/wise-wordmark": { WiseWordmark: () => "Wise Invest" },
  "@/components/vip-entry.module.css": { motion: "vip-motion" },
  "./website.module.css": { brand: "brand", panel: "panel", row: "row" },
  "./home-links.module.css": {},
  "@/lib/config": { siteConfig: { url: path => "https://www.wise-invest.org" + path } },
});
const { wiseSites, wiseDestinations } = load("lib/wise-sites.ts");
const { default: Page, metadata } = load("app/website/page.tsx");
const html = renderToStaticMarkup(createElement(Page));
const links = [...html.matchAll(/<a\b[^>]+>/g)].map(match => match[0]);
const ticks = process.env.NODE_ENV === "development" ? "http://127.0.0.1:5555" : "https://www.wise-etf.com";

test("two primary sites group direct feature links, with independent VIP and SIM", () => {
  assert.deepEqual(wiseSites.map(site => site.name), ["WiseTicks", "Wise Invest", "Wise VIP", "Wise SIM"]);
  assert.deepEqual(wiseSites.map(site => site.url), [ticks + "/", "/", "https://vip.wise-invest.org/join", "https://www.wise-sim.org/"]);
  assert.deepEqual(wiseSites.map(site => site.links.length), [5, 5, 0, 0]);
  assert.equal(metadata.alternates.canonical, "https://www.wise-invest.org/website");
  assert.equal((html.match(/<h2>/g) || []).length, 4);
  assert.equal((html.match(/vip-motion/g) || []).length, 1);
  assert.equal(links.length, 14);
  for (const entry of [...wiseSites, ...Object.values(wiseDestinations)]) {
    const found = links.filter(link => link.includes('href="' + entry.url + '"'));
    assert.equal(found.length, 1, entry.name);
    assert.ok(html.includes(entry.name));
    assert.ok(fs.existsSync(new URL("../public" + entry.icon, import.meta.url)), entry.icon);
    if (entry.url.startsWith("/")) assert.doesNotMatch(found[0], /target=/);
    else {
      assert.match(found[0], /target="_blank"/);
      assert.match(found[0], /rel="noopener noreferrer"/);
    }
  }
});

test("calendar, offerings, holdings, library and witness open in the right site", () => {
  const d = wiseDestinations;
  assert.equal(d.ipo.url, ticks + "/ipo");
  assert.equal(d.holdings.url, ticks + "/hold");
  assert.equal(d.industry.url, ticks + "/stocks?view=sectors");
  assert.equal(d.crypto.url, ticks + "/crypto?view=market");
  assert.equal(d.subscription.url, "/ipo");
  assert.equal(d.anthology.url, "/anthology");
  assert.equal(d.witness.url, "/witness");
  assert.match(read("app/home-market-board.tsx"), /\/hold\/companies\/\$\{encodeURIComponent\(symbol\)\}/);
  for (const file of ["app/website/page.tsx", "components/footer.tsx", "lib/wise-sites.ts", "app/vip/page.tsx", "app/home-sites.tsx"]) {
    assert.doesNotMatch(read(file), /(?:wise-(?:ipo|hold|witness)\.com|(?:chain|crypto)\.wise-invest\.org)/);
  }
});

test("sitemap lists canonical author and text pages once, with years but no viewer state or PDFs", () => {
  const { authors, entries, directoryHref, documentHref } = loadTsModule("lib/anthology/catalog.ts");
  const urls = loadTsModule("app/sitemap.ts").default().map(({ url }) => {
    assert.doesNotMatch(url, /&(?!amp;)|&amp;amp;/);
    return new URL(url.replaceAll("&amp;", "&"));
  });
  const paths = urls.map(url => url.pathname + url.search);
  const expected = ["/anthology", ...authors.map(({ id }) => directoryHref({ person: id }))];
  for (const item of entries) {
    if (item.path.endsWith(".pdf")) continue;
    for (const year of item.years ?? [undefined]) expected.push(documentHref(item, year));
  }
  assert.equal(new Set(expected).size, expected.length);
  assert.deepEqual(paths.filter(path => path.startsWith("/anthology")).sort(), expected.sort());
  for (const route of ["/witness", "/website", "/ipo"]) {
    assert.equal(paths.filter(path => path === route).length, 1, route);
  }
  for (const { id } of authors) assert.ok(entries.some(entry => entry.person === id), id);
});

test("website panels keep actions visible without flip effects or timed rotation", () => {
  assert.doesNotMatch(read("app/website/page.tsx") + read("app/website/website.module.css"), /@keyframes|rotate[XYZ]?\(|rotate-|animate-|animation|perspective|preserve-3d|setInterval|setTimeout|RotateCcw/);
});


test("home shortcuts precede the reading area and link directly to all five destinations", () => {
  const page = read("app/page.tsx");
  assert.match(page, /<HomeSites \/>[\s\S]*<HomeRecentArticles/);
  const { HomeSites } = load("app/home-sites.tsx");
  const nav = renderToStaticMarkup(createElement(HomeSites));
  const anchors = [...nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/g)];
  assert.deepEqual(anchors.map(a => a[1]), ["/anthology", ticks + "/hold", ticks + "/ipo", "/platforms/hong-kong-banks", "/witness"]);
  for (const [tag, href] of anchors) {
    assert.equal(tag.includes('target="_blank"'), href.startsWith(ticks));
    if (href.startsWith(ticks)) assert.match(tag, /rel="noopener noreferrer"/);
  }
  for (const name of ["巴菲特", "芒格", "段永平", "李录"]) assert.ok(nav.includes(name));
});
