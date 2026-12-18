import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTsLoader, loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { entries, authors, readings, letterText, normalize, resolveLocation, documentHref, legacyHashHref } =
  load("lib/anthology/catalog.ts");
const { getArticleById } = load("lib/anthology/index.ts");
const { getReaderDocument } = load("lib/anthology/reader-document.ts");
const { GET: figure } = load("app/anthology/figure/route.ts");
const { searchAnthology } = load("lib/anthology/search.ts");
const { getTicksHref } = load("lib/home-journeys.ts");
const resolveHref = href => resolveLocation(Object.fromEntries(new URL(href, "https://example.org").searchParams));

const { default: Page, generateMetadata } = createTsLoader({
  "next/link": ({ prefetch, ...props }) => createElement("a", props),
  "next/image": props => createElement("img", props),
  "next/navigation": { useRouter: () => ({}) },
  "next/dynamic": () => () => null,
  "./anthology.module.css": {},
})("app/anthology/page.tsx");

test("anthology holdings links open the institution directory or the author's specific portfolio", async () => {
  const holdingsLinks = async params => {
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve(params) }));
    return [...new Set(Array.from(html.matchAll(/href="([^"]*\/hold(?:\/[^"]*)?)"/g), match => match[1]))];
  };
  assert.deepEqual(await holdingsLinks({}), [getTicksHref("/hold/institutions")]);
  for (const person of ["munger", "buffett", "duan", "lilu"]) {
    const item = entries.find(e => e.person === person);
    const expected = person === "munger" ? "/hold/institutions" : "/hold/institutions/" + person;
    assert.deepEqual(await holdingsLinks({ file: item.path }), [getTicksHref(expected)], person);
  }
});

test("the first HTML contains the selected reading before browser effects run", async () => {
  const item = entries.find(e => e.years?.includes(2022));
  const props = { searchParams: Promise.resolve({ id: item.id, year: "2022", from: "all", saved: "1" }) };
  const metadata = await generateMetadata(props);
  assert.ok(metadata.alternates.canonical.endsWith(documentHref(item, 2022)));
  assert.equal(metadata.robots.index, true);
  const html = renderToStaticMarkup(await Page(props));
  assert.match(html, /<article[\s\S]*查理和我选择的不是股票，我们选择的是公司。/);
  assert.doesNotMatch(html, /正在打开股东信|data:image\//);
  const filtered = await generateMetadata({ searchParams: Promise.resolve({ saved: "1" }) });
  assert.equal(filtered.robots.index, false);
});

test("registered files are unique, exist, and resolve by HOLD bookmark, old hash and main-site ID", () => {
  assert.equal(entries.length, 66);
  assert.equal(new Set(entries.map(e => e.id)).size, entries.length);
  assert.equal(new Set(entries.map(e => e.path)).size, entries.length);
  assert.deepEqual(authors.map(p => entries.filter(e => e.person === p.id).length), [35, 14, 10, 7]);
  for (const entry of entries) {
    assert.ok(existsSync("lib/anthology/documents/" + entry.path), entry.path);
    assert.equal(resolveLocation({ person: entry.person, file: entry.path }).entry, entry);
    assert.equal(resolveLocation({ article: entry.id }).entry, entry);
    assert.equal(resolveHref(legacyHashHref("#" + encodeURIComponent(entry.id))).entry, entry);
    assert.equal(resolveHref(legacyHashHref("#" + entry.person + "/" + encodeURIComponent(entry.path))).entry, entry);
  }
  assert.equal(resolveLocation({ author: "李录" }).filters.person, "lilu");
  assert.equal(resolveLocation({ person: "Li Lu" }).filters.person, "lilu");
});

test("invalid inputs cannot select a different file or a fabricated letter", async () => {
  for (const params of [{ file: "../package.json" }, { person: "missing" },
    { id: "missing" }, { file: "unknown", id: entries[0].id }, { file: "" },
    { id: "1968-1978 股东大会", year: "1970" }, { id: "2001-2010 股东大会", year: "2010" }]) {
    assert.equal(resolveLocation(params).invalid, true);
  }
  assert.equal(legacyHashHref("#%xx"), undefined);
  assert.equal(await getArticleById("../../package.json"), null);
  assert.equal(await getReaderDocument("../../package.json"), null);
  assert.equal(await getReaderDocument("2001-2010 股东大会", 2010), null);
  assert.equal(await getReaderDocument(entries.find(e => e.path.endsWith(".pdf")).id), null);
  assert.equal((await figure(new Request("http://localhost/anthology/figure?id=a&index=-1"))).status, 400);
});

test("initial text is scoped to one year, with retrievable figures outside the HTML", async () => {
  const item = entries.find(e => e.years?.includes(2016));
  const selected = await getArticleById(item.id, 2016);
  const doc = await getReaderDocument(item.id, 2016);
  assert.match(doc.content, /^## 2016年巴菲特致股东的信/);
  assert.doesNotMatch(doc.content, /data:image|## 2017年/);
  const url = new URL(doc.content.match(/\]\((\/anthology\/figure\?[^)]+)\)/)[1], "http://localhost");
  const image = await figure(new Request(url));
  assert.equal(image.status, 200);
  const [type, data] = selected.content.match(/data:(image\/\w+);base64,([A-Za-z0-9+/=]+)/).slice(1);
  assert.equal(image.headers.get("Content-Type"), type);
  assert.equal(Buffer.from(await image.arrayBuffer()).toString("base64"), data);
  url.searchParams.set("index", String(doc.figures.length));
  assert.equal((await figure(new Request(url))).status, 404);
  const full = await getArticleById(item.id);
  assert.match(full.content, /## 2017年/);
});

test("reader keeps list filters and position without allowing arbitrary return URLs", () => {
  const item = entries.find(e => e.years?.includes(1996));
  const back = { kind: "股东信", q: "能力圈", page: "2", saved: "1" };
  const href = documentHref(item, 1996, "buffett-1996-circle-of-competence", back);
  const location = resolveHref(href);
  assert.equal(location.filters.person, undefined);
  assert.deepEqual(location.filters, { ...back, person: undefined, category: undefined });
  assert.equal(location.reading.year, 1996);
  assert.equal(resolveHref(documentHref(item, 1996, "unknown")).reading, undefined);
  assert.equal(resolveHref(documentHref(item) + "&from=https://example.org").filters.person, "buffett");
  assert.equal(resolveHref(documentHref(item, 1996, undefined, { person: "lilu" })).filters.person, "lilu");
  const last = entries.filter(e => e.person === "buffett").at(-1);
  assert.equal(resolveHref(documentHref(last)).filters.page, "3");
});

test("every registered document loads, all 67 letter sections and three passage anchors exist", async () => {
  const years = [];
  for (const item of entries) {
    const article = await getArticleById(item.id);
    assert.ok(article?.content?.trim(), item.path);
    if (item.path.endsWith(".pdf")) assert.equal(article.content, "__PDF__:" + item.path);
    if (item.path.endsWith(".md")) assert.ok(!article.content.startsWith("__PDF__:"));
    if (!item.years) continue;
    const actual = [...article.content.matchAll(/^## (\d{4})年巴菲特致股东的信/gm)].map(m => Number(m[1]));
    assert.deepEqual(actual, item.years);
    for (const year of item.years) {
      years.push(year);
      const section = letterText(article.content, year);
      assert.ok(section?.startsWith("## " + year + "年巴菲特致股东的信"));
      assert.equal(section.match(/^## \d{4}年巴菲特致股东的信/gm).length, 1);
      const reading = readings.find(r => r.year === year);
      if (reading) assert.ok(normalize(section).includes(normalize(reading.anchor)), reading.id);
    }
  }
  assert.equal(new Set(years).size, 67);
  assert.equal(readings.filter(r => years.includes(r.year)).length, 3);
});

test("query matches aliases, publication years and text without returning document bodies", async () => {
  const lilu = entries.filter(e => e.person === "lilu").map(e => e.id);
  for (const term of ["Li Lu", "李录", "lilu"]) {
    assert.deepEqual((await searchAnthology(term)).map(e => e.id), lilu);
  }
  assert.deepEqual(await searchAnthology("巴菲特1996年股东信"), [{id: "1990-2000 股东大会", year: 1996}]);
  assert.deepEqual(await searchAnthology("巴菲特 2010 股东信"), []);
  const hits = await searchAnthology("1996 能力圈");
  assert.ok(hits.some(hit => hit.year === 1996 && hit.inText));
  assert.ok(hits.every(hit => !("content" in hit)));
});
