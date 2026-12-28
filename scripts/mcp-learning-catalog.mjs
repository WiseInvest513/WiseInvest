// Run after editing public courses in the adjacent WiseTicks checkout.
// Only static course data is imported, never the protected futures lessons.
import { readFileSync, writeFileSync } from "node:fs";
import { resolveWiseTicks } from "./lib/mcp-wiseticks.mjs";
const directory = new URL("src/learn/", resolveWiseTicks());
const { LEARN_INDEX_PAGES } = await import(new URL("learning-index-model.js", directory));
const { LEARN_HUB_ENTRIES } = await import(new URL("learning-hub.js", directory));

const publicPaths = new Set(["/learn/etf", "/learn/stocks", "/learn/crypto", "/learn/options"]);
const ids = new Set();
const lessons = [];
for (const page of LEARN_INDEX_PAGES) {
  const menu = LEARN_HUB_ENTRIES.find(r => r.path === page.path);
  if (!publicPaths.delete(page.path) || !menu || menu.note || page.robots) {
    throw new Error("Review course access before importing " + page.path);
  }
  const { intro, approach, followUp } = page.course;
  for (const [index, stage] of page.stages.entries()) {
    const { id, shortTitle, title, description, explanation, checklist, table, purchase } = stage;
    if (!/^[a-z][a-z0-9-]+$/.test(id) || ids.has(id) || !title || !description || !explanation) {
      throw new Error("Missing or duplicated course content for " + id);
    }
    ids.add(id);
    const body = [description, explanation];
    const links = new Map();
    function link({ label, href, topic }) {
      const target = new URL(href, "https://www.wise-etf.com" + page.path);
      if (!href || !(label || topic) || target.protocol !== "https:" || target.username || target.password ||
        target.port || /(?:invite|signup|referral|\/admin|\/account\/|\/learn\/futures)/i.test(target.href)) {
        throw new Error("Check learning reference on " + id);
      }
      links.set(target.href, { title: label || topic, url: target.href });
    }
    if (table) {
      body.push(table.caption, [table.headings, ...table.rows].map(row => row.join(" | ")).join("\n"), table.note);
    }
    if (index === 0) {
      body.push(intro.heading, intro.description, ...intro.terms.map(t => t.label + " · " + t.detail));
    }
    if (purchase) {
      for (const route of purchase.routes) {
        body.push(route.title, route.tag, route.obtained, ...route.steps.map(step => step.title + " · " + step.detail), route.distinction);
        link(route.tutorial);
        link(route.source);
      }
      body.push(purchase.note);
    }
    const quiz = stage.practice ?? (index === 0 && page.course.practice);
    if (quiz) {
      body.push(quiz.heading, quiz.question, ...quiz.fields.map(item => "选项 · " + item.value), "解析 · " + quiz.feedback);
      if (quiz.sourceHref) link({ label: quiz.sourceLabel, href: quiz.sourceHref });
    }
    body.push(...checklist.map(line => "• " + line));
    stage.links.forEach(link);
    if (index === page.stages.length - 1) {
      body.push(approach.heading, approach.intro);
      for (const route of [approach.earlier, approach.current]) body.push(route.title, route.steps.join(" → "), route.summary);
      body.push(followUp.heading, followUp.description);
      link({ label: followUp.action, href: page.seriesHref });
      followUp.tutorials.forEach(link);
    }
    lessons.push({
      id, path: page.path, course: page.heading, updated: page.updatedAt ?? null,
      title, shortTitle, summary: description, text: body.filter(Boolean).join("\n"), links: [...links.values()],
    });
  }
}
if (publicPaths.size) throw new Error("Missing public courses " + [...publicPaths]);
const target = new URL("../lib/mcp/learning-catalog.json", import.meta.url);
const output = JSON.stringify(lessons, null, 2) + "\n";
if (process.argv.includes("--check")) {
  if (readFileSync(target, "utf8") !== output) throw new Error("Refresh with node scripts/mcp-learning-catalog.mjs");
} else writeFileSync(target, output);
console.log(lessons.length, "public WiseTicks lessons");
