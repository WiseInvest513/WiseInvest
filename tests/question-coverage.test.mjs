import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

// Only inspect the anchors the renderer emits in text. Never render protected
// article components or persist article contents as part of this local audit.
const load = createTsLoader({
  "@/components/article-image": {},
  "@/components/article-registration-card": {},
  "@/components/article-link-card": {},
  "@/components/article-vip-invitation": {},
  "@/components/article-vip-reference-prompt": {},
});
const { questionKeywords, splitQuestionText, findQuestionSlug } = load("lib/question-keywords.ts");
const { questionTopics } = load("lib/question-topics.ts");
const { questionMarketLinks } = load("lib/question-markets.ts");
const { marketStories, storyMarkdown } = load("lib/market-notes.ts");
const { marketDays, getMarketDayPath } = load("lib/market-calendar.ts");
const { getAllArticles } = load("lib/articles.ts");
const { splitArticleLead } = load("lib/article-lead.ts");
const { renderMarkdown, extractToc } = load("lib/article-renderer.tsx");

test("reviewed aliases preserve original text, respect word boundaries and resolve to a single canonical slug", () => {
  const canonical = new Set(questionTopics.map(topic => topic.slug));
  assert.equal(canonical.size, questionTopics.length);
  for (const {slug, aliases} of questionKeywords) {
    assert.ok(canonical.has(slug), slug);
    for (const word of aliases) {
      assert.equal(findQuestionSlug(word),slug,word);
      const text = word + "，" + word;
      const parts = splitQuestionText(text, new Set());
      assert.equal(parts.map(p => p.text).join(""), text);
      assert.deepEqual(parts.filter(p => p.slug).map(p => p.slug),[slug]);
    }
  }
  assert.equal(findQuestionSlug("C2 C 安不安全？"),"c2c");
  assert.equal(findQuestionSlug("什么是核心ＰＰＩ？"),"ppi");
  assert.equal(findQuestionSlug("Shipping CPA PPS CTO PC FCFX P2P 借贷 Form CRS"), undefined);
});

test("market examples link to matching handbooks or calendar pages, never unrelated topics", () => {
  const paths = new Set([...marketStories.map(s=>s.href), ...marketDays.map(getMarketDayPath), "/market-calendar"]);
  for (const { slug } of questionKeywords) {
    const links = questionMarketLinks(slug);
    if (!links) continue;
    const local = [...links.records,links.calendar].map(item=>item.href);
    assert.equal(local.length, new Set(local).size);
    for (const href of local) assert.ok(paths.has(href),href);
    assert.equal(new URL(links.tool.href).hostname,"www.wise-etf.com");
    if (slug === "ppi") assert.ok(links.records.every(item => item.title.toUpperCase().includes("PPI")));
  }
  assert.equal(questionMarketLinks("c2c"), undefined);
  assert.equal(questionMarketLinks("unknown"), undefined);
});

function linksFor(blocks) {
  const seen = new Set();
  const found = [];
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node?.props) return;
    const slug = node.props["data-question-slug"];
    if (slug) {
      assert.equal(node.props.href, "/questions/" + slug);
      assert.ok(questionTopics.some(t=>t.slug === slug),slug);
      found.push(slug);
    }
    visit(node.props.children);
  }
  for (const text of blocks) {
    visit(renderMarkdown(text, extractToc(text), undefined, [], [], undefined, undefined, seen));
  }
  assert.deepEqual(found,[...seen]);
  return found;
}

test("content-wide first mentions reach reviewed topics without duplicate links", t => {
  const stats = {};
  const articles = getAllArticles();
  let matched = 0;
  for (const article of articles) {
    const {lead, body} = splitArticleLead(article.content);
    const links = linksFor([lead, body]);
    if (links.length) matched++;
    for (const slug of links) stats[slug] = (stats[slug] ?? 0) + 1;
  }
  const daily = marketStories.map(story => linksFor([
    storyMarkdown(story.entries.slice(story.entries.indexOf(story.lead)),story.slug),
  ]));
  t.diagnostic(JSON.stringify({ articles: articles.length, matched, byTopic: stats,
    daily: daily.length, dailyMatched: daily.filter(ids=>ids.length).length }));
});
