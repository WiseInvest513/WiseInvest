import assert from "node:assert/strict";
import test from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const load = createTsLoader({
  "./vip-benefits-card.module.css": {}, "./vip-entry.module.css": {}, "./overview.module.css": {},
  "./story-list.module.css": {}, "../home-recent-articles.module.css": {},
  "./question-reader.module.css": {}, "./post.module.css": {}, "./daily.module.css": {},
  "../../market-calendar/event-list": { shortDate: date => date },
  "@/components/article-link-card": {
    ArticleLinkCardGroup: ({ children }) => children,
    ArticleLinkCard: ({ href }) => h("a", { href }, "研报"),
  },
});
const { getDailyQuestions } = load("app/daily/[slug]/daily-questions.ts");
const { QuestionReader } = load("app/daily/[slug]/question-reader.tsx");
const { StoryTags } = load("app/daily/story-list.tsx");
const { DailyRelated } = load("app/daily/[slug]/related.tsx");
const { getDailyContext, macroHref, earningsHref } = load("lib/market-day-context.ts");
const { questionTopics } = load("lib/question-topics.ts");
const { getStoryBySlug } = load("lib/market-notes.ts");

function note(title, tags, body, category = "经济数据") {
  const lead = { tags, title, sections: [{ heading: "数据", paragraphs: [body] }] };
  return { event: { title, category, date: "2026-12-15" }, entries: [lead], lead };
}
const render = (component, props) => renderToStaticMarkup(h(component, props));

test("a macro note starts with the current release, deduplicates aliases and carries only relevant explanations", () => {
  const story = note("美国11月PPI与核心PPI", ["核心PPI", "PPI"], "生产者价格指数，ＣＰＩ");
  const topics = getDailyQuestions(story, ["PPI", "CPI", "PCE"]);
  assert.deepEqual(topics.map(t => t.slug), ["ppi", "cpi", "pce"]);
  const ppi = questionTopics.find(t => t.slug === "ppi");
  assert.equal(topics[0].questions[0].answer, ppi.answer);
  assert.ok(topics[0].questions.some(q => q.aliases?.includes("核心 PPI")));
  assert.deepEqual(Object.keys(topics[0]).sort(), ["featured", "name", "questions", "slug"]);
  const html = render(QuestionReader, { topics, children: "手记", rail: "目录" });
  assert.match(html, /href="\/questions\/ppi"/);
  assert.match(html, /href="\/questions"/);
  assert.match(html, /搜索本篇问答/);
  assert.ok(html.includes(ppi.title) && html.includes(ppi.answer));
  assert.doesNotMatch(html, /资本开支|自由现金流/);
});

test("earnings feature cash flow and CapEx, with late references available by click only", () => {
  const story = note("甲骨文（ORCL）财报", ["自由现金流"], "FCF 和资本开支，CapEx", "美股财报");
  story.entries.push({ sections: [{ heading: "盘后", paragraphs: ["明天还有 PPI"] }] });
  const topics = getDailyQuestions(story, []);
  assert.deepEqual(topics.map(t => [t.slug, t.featured]), [["free-cash-flow", true], ["capex", true], ["ppi", false]]);
  const html = render(QuestionReader, { topics });
  assert.match(html, /href="\/questions\/free-cash-flow"/);
  assert.match(html, /资本开支/);
  assert.doesNotMatch(html, /PPI|CPI|C2C/);
});

test("skip unrelated notes, asset names, links, code and ambiguous abbreviations; keep the other rail content", () => {
  const story = note("就业报告", [], "shipping，Form CRS，P2P 借贷，FCFX，![PPI](chart.webp) [CPI](/abc) `capex`");
  const topics = getDailyQuestions(story, []);
  assert.deepEqual(topics, []);
  const html = render(QuestionReader, { topics, children: "手记正文", rail: "继续追踪" });
  assert.ok(html.includes("手记正文") && html.includes("继续追踪"));
  assert.doesNotMatch(html, /本篇问答|dialog|questions/);
  assert.deepEqual(getDailyQuestions(note("零售销售", [], "CRS 与 C2C"), []).map(t => t.slug), ["retail-sales","crs","c2c"]);
});

test("both PPI tags offer lookups on the detail page, every tag still filters the directory", () => {
  const story = note("美国PPI", ["宏观数据", "PPI", "核心PPI", "美国通胀"], "");
  const list = render(StoryTags, { story });
  const detail = render(StoryTags, { story, questionSlugs: new Set(["ppi"]) });
  for (const tag of story.lead.tags) {
    const url = 'href="/daily?tag=' + encodeURIComponent(tag) + '"';
    assert.ok(list.includes(url) && detail.includes(url));
  }
  assert.doesNotMatch(list, /data-question-slug/);
  assert.equal(detail.match(/data-question-slug="ppi"/g)?.length, 2);
  assert.match(detail, /查看问答：核心PPI/);
  assert.match(detail, /筛选「核心PPI」手记/);
});

test("post sidebars retain historical data, research and WiseTicks while date briefs retain their standalone explanation", () => {
  const { event } = getStoryBySlug("us-ppi-2026-11");
  const context = getDailyContext([event]);
  const post = render(DailyRelated, { context, explained: true });
  assert.ok(post.includes(macroHref) && post.includes("研报"));
  assert.ok(!post.includes(context.macro.note));
  const daily = render(DailyRelated, { priorities: [event] });
  assert.ok(daily.includes(context.macro.note));
  assert.equal((daily.match(/data-vip-benefits-card="daily-report"/g) ?? []).length, 1);
  assert.doesNotMatch(post, /data-vip-benefits-card/);
  for (const price of context.macro.prices) if (price.report) assert.ok(post.includes(price.code));
  const oracle = getStoryBySlug("oracle-fy2027-q2");
  const report = render(DailyRelated, { context: getDailyContext([oracle.event]), explained: false });
  assert.ok(report.includes(earningsHref) && report.includes("ORCL") && report.includes("研报"));
  assert.ok(!report.includes(macroHref));
});
