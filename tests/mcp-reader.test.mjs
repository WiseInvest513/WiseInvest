import test from "node:test";
import assert from "node:assert/strict";
import { createTsLoader, loadTsModule as load } from "./helpers/load-ts-module.mjs";

const { readArticle, articleSections } = load("lib/mcp/reader.ts");
const { publicArticles } = load("lib/mcp/public-articles.ts");
const { ToolError, WISE } = load("lib/mcp/core.ts");
const { getAllArticles } = load("lib/articles.ts");
const { getArticleIdByPath, getArticleRoute } = load("lib/article-routes.ts");
const { splitArticleLead } = load("lib/article-lead.ts");
const { extractToc, resolveArticleReadingLocation } = load("lib/article-reading-location.ts");
const { parseRegistrationCallout } = load("lib/article-registration.ts");
const { registrationChannels } = load("lib/registration-channels.ts");

const published = getAllArticles();
const codes = new Set(Object.values(registrationChannels).filter(c => c.code).map(c => c.code.toLowerCase()));
function registration(line) {
  return parseRegistrationCallout(line) ?? parseRegistrationCallout("> " + line);
}
for (const article of published) {
  for (const line of article.content.split("\n")) {
    const code = registration(line.trim())?.code;
    if (code) codes.add(code.toLowerCase());
  }
}

function fixtureReader(content) {
  const article = { ...publicArticles().get("IBKR"), content };
  const articles = new Map([[article.id, article]]);
  return createTsLoader({ "./public-articles": { publicArticles: () => articles } })("lib/mcp/reader.ts").readArticle;
}

// Exercise the continuation just as it is serialized to the tool caller.
function readAll(input, read = readArticle) {
  const pages = [];
  const texts = new Map();
  let args = input;
  do {
    const reply = read(args);
    const { data } = reply;
    pages.push(reply);
    assert.equal(data.articleId, input.articleId);
    assert.equal(data.page, pages.length);
    assert.equal(data.pageCount, pages[0].data.pageCount);
    assert.equal(data.scope, input.section !== undefined ? "section" : input.query ? "matches" : "article");
    assert.deepEqual(data.fullRead, { articleId: input.articleId });
    assert.ok(data.page <= data.pageCount);
    assert.equal(Boolean(data.nextPage), data.page < data.pageCount);
    if (data.scope === "article" && texts.size) {
      const lastSection = [...texts.keys()].at(-1);
      const firstSection = data.introduction ? 0 : data.passages[0]?.section;
      assert.ok(firstSection >= lastSection, input.articleId);
    }
    let size = data.introduction.length;
    if (data.introduction) {
      assert.ok(data.introduction.isWellFormed(), input.articleId);
      texts.set(0, (texts.get(0) ?? "") + data.introduction);
    }
    for (const { section, offset, text, title, url } of data.passages) {
      const previous = texts.get(section) ?? "";
      assert.equal(offset, previous.length, input.articleId);
      assert.deepEqual({ section, title, url }, data.sections[section - 1]);
      assert.ok(reply.sources.some(s => s.url === url));
      assert.ok(text && text.isWellFormed(), input.articleId);
      texts.set(section, previous + text);
      size += text.length;
    }
    assert.ok(size <= 8000, input.articleId);
    if (!data.nextPage) break;
    args = JSON.parse(JSON.stringify(data.nextPage));
    assert.equal(data.revision, pages[0].data.revision);
    assert.deepEqual(args, { ...input, page: data.page + 1, revision: data.revision });
  } while (true);
  return { pages, texts };
}

// Compare each visible source line independently of the MCP chapter parser.
// Keep explanations, table cells, link labels, image descriptions and fee terms.
function sourceLines(markdown) {
  return markdown.replace(/<!--[\s\S]*?-->/g, "").split("\n").map(raw => {
    const line = raw.trim();
    // A standalone video player has no visible article text. Its adjacent
    // caption and the ordinary link to the video must still round-trip.
    if (/^<iframe\b[^>]*>\s*<\/iframe>$/i.test(line)) return "";
    if (/^---$|^\|[-: |]+\|$/.test(line)) return "";
    const card = registration(line);
    const visible = card ? [card.title, card.benefitText].filter(Boolean).join(" · ") : line;
    return visible.replace(/^(?:>|#{3,4})(?:\s+|$)/, "")
      .replace(/(!?)\[([^\]]*)\]\([^)]+\)/g, (_, image, label) => image && label ? "〔图示 " + label + "〕" : label)
      .replace(/(?:https?:\/\/|www\.)[^\s，。；、）]+/gi, "")
      .replace(/\{card\}|\*\*|\x60/g, "")
      .replace(/[\w-]+/g, word => codes.has(word.toLowerCase()) ? "〔已省略〕" : word)
      .trim();
  }).filter(Boolean);
}

test("public edits invalidate a continuation even if the editor keeps the same dates", () => {
  const content = "## 一、费用是多少？\n\n" + "原文。".repeat(3200);
  const input = { articleId: "IBKR" };
  const first = fixtureReader(content)(input).data;
  const hidden = fixtureReader(content + "\n<!-- private note -->")(input).data;
  const revised = fixtureReader(content + "\n\n| 复星 | $20.99 | $0.99 |");
  const latest = revised(input).data;
  assert.match(first.revision, /^[a-f0-9]{32}$/);
  assert.equal(first.revision, hidden.revision);
  assert.equal(first.updated, latest.updated);
  assert.notEqual(first.revision, latest.revision);
  assert.throws(() => revised(first.nextPage), /文章内容已更新/);
  assert.equal(revised(latest.nextPage).data.revision, latest.revision);
  assert.equal(revised({ ...input, page: 2 }).data.page, 2);
});

test("every published article and every individual chapter reconstruct the source across all pages", () => {
  assert.deepEqual(new Set(publicArticles().keys()), new Set(published.map(a => a.id)));
  for (const article of published) {
    const { id: articleId, content } = article;
    const { lead, body } = splitArticleLead(content);
    const toc = extractToc(body).filter(h => h.level <= 2);
    const chunks = body.split(/^#{1,2}[ \t]+.+$/gm);
    const introduction = toc.length ? sourceLines(lead + "\n" + chunks.shift()) : [];
    if (!toc.length) chunks[0] = lead + "\n" + chunks[0];
    const { pages, texts } = readAll({ articleId });
    const { sections, hasIntroduction, url } = pages[0].data;
    assert.equal(url, WISE + getArticleRoute(article));
    assert.equal(hasIntroduction, introduction.length > 0);
    assert.equal(texts.get(0) ?? "", introduction.join("\n"), articleId);
    if (hasIntroduction) {
      const opening = readAll({ articleId, section: 0 });
      assert.deepEqual([...opening.texts], [[0, texts.get(0)]], articleId);
    }
    assert.equal(sections.length, chunks.length, articleId);
    assert.deepEqual([...texts.keys()], [...(hasIntroduction ? [0] : []), ...sections.map(s => s.section)]);
    for (const [i, chapter] of sections.entries()) {
      const section = i + 1;
      const label = articleId + " §" + section;
      assert.equal(chapter.section, section, label);
      assert.equal(chapter.url, toc.length ? url + "#" + toc[i].id : url, label);
      if (toc.length) {
        const heading = resolveArticleReadingLocation(content, chapter.url).heading;
        assert.equal(chapter.title, sourceLines(heading)[0], label);
      }
      const expected = sourceLines(chunks[i]);
      assert.ok(expected.length, label);
      assert.deepEqual(texts.get(section).split("\n"), expected, label);
      const direct = readAll({ articleId, section });
      assert.deepEqual([...direct.texts], [[section, texts.get(section)]], label);
    }
    for (const reply of pages) {
      const { related, series, references, introduction, passages } = reply.data;
      const text = [introduction, ...passages.map(p => p.text)].join("");
      assert.doesNotMatch(text, /https?:|\{card\}|\]\(|<!--|<\/?[a-z]+\b[^>]*>|同步最新政策|\/content\//i, articleId);
      const encoded = JSON.stringify(reply).toLowerCase();
      for (const code of codes) assert.ok(!encoded.includes(code), articleId);
      for (const ref of references) {
        assert.ok(reply.sources.some(s => s.url === ref.url), articleId);
        if (ref.articleId) continue;
        assert.equal(new URL(ref.url).protocol, "https:");
        assert.doesNotMatch(ref.url, /[?#]|\/referral\/|partner\.|invite\./i);
        assert.ok(content.includes(ref.url) || content.includes(decodeURI(ref.url)), articleId);
      }
      for (const link of [...related, series?.previous, series?.next, ...references.filter(r => r.articleId)].filter(Boolean)) {
        const target = new URL(link.url);
        assert.equal(target.origin, WISE);
        assert.equal(getArticleIdByPath(target.pathname), link.articleId);
        assert.ok(publicArticles().has(link.articleId));
      }
    }
  }
});

test("historical VIP articles keep their own dates, guides and final chapters", () => {
  for (const [articleId, date, section, anchor, ending] of [
    ["VIP", "2026-09-03", 7, "#h-14", /我在 Wise VIP 大家庭里面等待大家来一起共建了/],
    ["VIP001", "2026-09-05", 15, "#h-14", /保持本金，保持判断，保持耐心/],
    ["VIP002", "2026-09-12", 7, "#h-31", /历史表现也不保证未来结果/],
  ]) {
    const { data } = readArticle({ articleId, section });
    assert.equal(data.date, date);
    assert.ok(data.guide.status);
    assert.equal(new URL(data.passages[0].url).hash, anchor);
    assert.match(data.passages[0].text, ending);
  }
});

test("C2C reading distinguishes payment, bank controls and the evidence in later chapters", () => {
  const { data } = readArticle({ articleId: "crypto-c2c-funding" });
  assert.match(data.introduction, /原订单/);
  assert.match(data.passages[0].text, /法币.*卖方收款账户/);
  const related = data.related.find(a => a.articleId === "crypto-c2c-freeze");
  const { data: risk } = readArticle({ articleId: related.articleId, query: "银行风控和司法冻结" });
  assert.equal(risk.passages[0].section, 3);
  assert.match(risk.passages[0].text, /有权机关/);
  assert.match(risk.passages[0].text, /银行官方渠道/);
  assert.match(readArticle({ articleId: related.articleId, section: 2 }).data.passages[0].text, /原订单内申诉/);
  assert.match(readArticle({ articleId: related.articleId, section: 5 }).data.passages[0].text, /拒绝付费解冻/);
  const last = readArticle({ articleId: data.articleId, section: 8 }).data.passages[0];
  const original = publicArticles().get(data.articleId).content;
  assert.equal(resolveArticleReadingLocation(original, last.url).heading, "八、这一笔做完，要留哪三份记录？");
  assert.match(last.text, /第一份是付款记录.*第三份是账户记录/);
});

test("registration, deposit and withdrawal retain qualifications, supporting links and table rows", () => {
  const { data: registration } = readArticle({ articleId: "biance-guide", query: "注册" });
  assert.match(registration.introduction, /邮箱或手机号/);
  assert.match(registration.passages[0].text, /实际居住地/);
  assert.ok(registration.related.some(a => a.articleId === "binance-first-deposit"));
  const deposit = readArticle({ articleId: "binance-first-deposit", section: 1 }).data;
  assert.match(deposit.passages[0].text, /外部钱包/);
  assert.match(deposit.passages[0].text, /站内划转/);
  const withdrawal = readArticle({ articleId: "kraken-bank-withdrawal", query: "银行" }).data;
  assert.match(withdrawal.passages[0].text, /收款账户归自己所有/);
  assert.match(withdrawal.guide.status, /历史/);
  const trace = readArticle({ articleId: withdrawal.articleId, section: 4 }).data;
  assert.match(trace.passages[0].text, /Success 说明已送交资金服务商/);
  assert.match(trace.passages[0].text, /Success 后五个工作日仍未收到/);
  assert.ok(trace.references.some(r => r.url.startsWith("https://support.kraken.com/articles/360000382543-")));
  const broker = readArticle({ articleId: "IBKR", section: 3 }).data;
  assert.match(broker.passages[0].text, /地址证明/);
  assert.ok(broker.related.some(a => a.articleId === "bank-broker-funding-details"));
  assert.ok(broker.series.next.articleId);
  assert.equal(new URL(broker.series.next.url).searchParams.get("series"), broker.series.id);
  const details = readArticle({ articleId: "bank-broker-funding-details", section: 3 }).data;
  assert.match(details.passages[0].text, /\| 收款账号 .*把证券账户编号填进银行账号栏 \|/);
  const cashout = readArticle({ articleId: "us-stock-money-status", section: 4 }).data;
  assert.match(cashout.passages[0].text, /Sent 还不是你的银行实收凭证/);
});

test("nested anchors, explicit chapter priority, fullRead and no matches", () => {
  const read = readArticle({ articleId: "IBKR", section: 4, query: "xyzzyunmatchablecanary" });
  const chapter = read.data.sections[3];
  assert.equal(new URL(chapter.url).hash, "#h-4");
  assert.equal(read.data.passages.length, 1);
  assert.match(read.data.passages[0].text, /电汇通知本身不会把钱从银行转进证券账户/);
  assert.ok(read.sources.some(s => s.url === chapter.url));
  assert.match(read.data.guide.prepare, /客户门户/);
  assert.match(read.data.directory.solution, /存款通知/);
  const miss = readArticle({ articleId: "IBKR", query: "xyzzyunmatchablecanary" }).data;
  assert.deepEqual(miss.passages, []);
  assert.equal(miss.introduction, "");
  assert.equal(miss.nextPage, undefined);
  assert.equal(readArticle(miss.fullRead).data.scope, "article");
});

test("fee calculations and an entire chapter of internal links remain readable", () => {
  for (const [articleId, section, example] of [
    ["okx-fee", 6, /返佣按平台的结算周期发放/],
    ["binance-fee", 5, /扣完返现的实际成本约 0.80 USDT/],
    ["gate-fee", 5, /净手续费就是 11.2 USDT/],
  ]) assert.match(readArticle({ articleId, section }).data.passages[0].text, example);
  const { data } = readArticle({ articleId: "kraken-guide", section: 10 });
  assert.match(data.passages[0].text, /Kraken 手续费怎么算/);
  assert.ok(data.references.some(r => r.articleId === "kraken-fee"));
  assert.ok(data.references.some(r => r.articleId === "gate-exchange-guide"));
});

test("company headings and legacy articles without headings retain the last paragraph", () => {
  for (const heading of ["# 第一、公司业务\n\n", ""]) {
    const content = "可读首段。\n\n" + "后续材料。".repeat(80) + "末段。";
    const read = fixtureReader(heading + content);
    const { data } = read({ articleId: "IBKR", section: 1 });
    assert.equal(data.passages[0].text, content.replace("\n\n", "\n"));
    assert.equal(new URL(data.passages[0].url).hash, heading ? "#h-0" : "");
  }
});

test("long chapters continue without losing a newline or splitting a surrogate pair", () => {
  const text = "起".repeat(7999) + "📚" + "承".repeat(6500) + "\n" + "转".repeat(9800) + "结尾。";
  const read = fixtureReader("开篇。\n\n## 一、长章节？\n\n" + text + "\n\n## 二、下一章？\n\n最后一段。");
  for (const args of [{}, { section: 1 }, { query: "结尾" }, { section: 1, query: "无关" }]) {
    const { pages, texts } = readAll({ articleId: "IBKR", ...args }, read);
    assert.ok(pages.length >= 3);
    assert.equal(texts.get(1), text);
    if (!args.section && !args.query) assert.deepEqual([...texts.keys()], [0, 1, 2]);
    else assert.deepEqual([...texts.keys()], [1]);
  }
  const longLead = fixtureReader(text + "\n\n## 一、正文？\n\n最后一段。");
  assert.deepEqual([...readAll({ articleId: "IBKR" }, longLead).texts], [[0, text], [1, "最后一段。"]]);
  assert.deepEqual([...readAll({ articleId: "IBKR", section: 0 }, longLead).texts], [[0, text]]);
});

test("unknown IDs, unregistered content and invalid chapter or page numbers fail closed", () => {
  for (const articleId of ["../.article-drafts", "constructor", "__proto__", "/admin", "missing"]) {
    assert.deepEqual(articleSections(articleId), []);
    assert.throws(() => readArticle({ articleId }), ToolError);
  }
  for (const n of [-1, 0, 1.2, 10000, NaN, Infinity]) {
    assert.throws(() => readArticle({ articleId: "IBKR", section: n }), ToolError);
    assert.throws(() => readArticle({ articleId: "IBKR", page: n }), ToolError);
  }
  const articles = load("lib/articles.ts");
  const ibkr = publicArticles().get("IBKR");
  const mocked = createTsLoader({
    "@/lib/articles": { ...articles, getAllArticles: () => [ibkr, { ...ibkr, id: "unregistered" }] },
    "@/lib/content-access": { requiresLoginForContent: path => path === getArticleRoute(ibkr) },
  });
  assert.equal(mocked("lib/mcp/public-articles.ts").publicArticles().size, 0);
});

test("hidden markup, registration codes and unsafe links are excluded without losing visible words", () => {
  const read = fixtureReader([
    "## 一、邀请链接和返佣怎么看？",
    "正文有[普通链接](https://example.org)，保留可读文字。手续费 < 2，到账 > 0。",
    "<script>\n## FORBIDDEN\n</script>", "<!--\n## FORBIDDEN\n-->", "<style>FORBIDDEN</style>",
    "<iframe src=\"https://example.org\">FORBIDDEN</iframe>", "\x60\x60\x60\nFORBIDDEN\n\x60\x60\x60",
    "> 注册 示例 · 邀请码：**INVITE_321** · 福利：同步最新政策",
    "[注册 旧平台](https://example.org/register) · 邀请码：**OLD_321** · 福利：同步最新政策",
    "输入 INVITE_321 或 OLD_321，先核对手续费。", "![对账图示](https://example.org/img.png)",
    "[资料](https://www.kraken.com/signup/hidden) [跳转](https://www.kraken.com/info?ref=hidden)",
    "## 二、后续材料？", "仍保留邀请链接和返佣说明。",
  ].join("\n\n"));
  const base = read({ articleId: "IBKR" }).data;
  assert.equal(base.sections.length, 2);
  assert.match(base.sections[0].title, /邀请链接和返佣/);
  assert.match(base.passages[0].text, /普通链接.*手续费 < 2，到账 > 0/);
  assert.match(base.passages[0].text, /先核对手续费/);
  assert.match(base.passages[0].text, /对账图示/);
  assert.equal(base.passages[1].text, "仍保留邀请链接和返佣说明。");
  for (const args of [{}, { section: 1 }, { section: 2 }, { query: "返佣" }, { query: "FORBIDDEN" }]) {
    const reply = read({ articleId: "IBKR", ...args });
    assert.doesNotMatch(JSON.stringify(reply), /FORBIDDEN|INVITE_321|OLD_321|example\.org|hidden|同步最新政策/i);
  }
});
