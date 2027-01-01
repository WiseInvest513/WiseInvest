import { createHash } from "node:crypto";
import { splitArticleLead } from "@/lib/article-lead";
import { getArticleLearningProfile } from "@/lib/article-learning-catalog";
import { extractToc } from "@/lib/article-reading-location";
import { getArticleReadingRecommendations } from "@/lib/article-reading-recommendations";
import { parseRegistrationCallout } from "@/lib/article-registration";
import { getArticleIdByPath, getArticleRoute } from "@/lib/article-routes";
import { getPrimaryArticleSeries, getSeriesReadingState, type SeriesReadingState } from "@/lib/article-series";
import type { AnyArticle } from "@/lib/articles";
import { registrationChannels } from "@/lib/registration-channels";
import { ToolError, type ToolResult, WISE } from "./core";
import { publicArticles } from "./public-articles";

// Some older articles repeat a card code in their summary or guide. Include
// codes from those cards as well as the current channel catalogue.
let codes: Set<string> | undefined;
function registrationCard(line: string) {
  return parseRegistrationCallout(line.startsWith("> ") ? line : "> " + line);
}

function registrationCodes() {
  if (codes) return codes;
  codes = new Set(Object.values(registrationChannels).flatMap(c => "code" in c ? [c.code.toLowerCase()] : []));
  for (const article of publicArticles().values()) {
    for (const line of article.content.match(/^.* · (?:邀请|优惠)码：.*$/gm) ?? []) {
      const code = registrationCard(line.trim())?.code;
      if (code) codes.add(code.toLowerCase());
    }
  }
  return codes;
}

export function plainArticleText(text: string) {
  const knownCodes = registrationCodes();
  return text.replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<\/?[a-z][^>]*>|(?:https?:\/\/|www\.)[^\s，。；、）]+|\{card\}|\*\*|`/gi, "")
    .replace(/[a-z0-9_-]+/gi, word => knownCodes.has(word.toLowerCase()) ? "〔已省略〕" : word)
    .trim();
}

// Collect citations from visible text only. Do not fetch, follow or surface sign-up links.
function referencesIn(line: string) {
  const sources: { title: string; url: string }[] = [];
  for (const [, label, raw] of line.matchAll(/(?<!!)\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g)) {
    if (!URL.canParse(raw)) continue;
    const url = new URL(raw);
    const official = /(?:^|\.)(?:gov\.cn|gov\.hk|gov)$/.test(url.hostname) ||
      /^(?:www\.(?:binance|okx|bitget|bybit|interactivebrokers|kraken)|support\.kraken|brokerage\.ibkr|wise)\.com$/.test(url.hostname);
    if (!official || url.username || url.password || url.port || url.search || url.hash) continue;
    if (/邀请|推荐|返佣|奖励|福利|链\s*接注册|affiliate|invite|referral|signup|join|register\//i.test(label + raw)) continue;
    const title = plainArticleText(label);
    if (title && !title.includes("〔已省略〕")) sources.push({ title, url: url.href });
  }
  return sources;
}

type Section = { section: number; title: string; url: string };
type Chapter = Section & { text: string };
type Source = { title: string; url: string; articleId?: string };
type Document = {
  chapters: Chapter[]; sources: Map<number, Source[]>; revision: string;
  guide: ReturnType<typeof publicGuide>;
};
const documents = new Map<string, Document>();

function publicGuide({ guideProfile: guide }: AnyArticle) {
  return guide && {
    audience: guide.audience.map(plainArticleText), outcomes: guide.outcomes.map(plainArticleText),
    prepare: plainArticleText(guide.prepare), status: plainArticleText(guide.status),
  };
}

// Stable across deployments. Only the public, filtered view belongs in a revision.
export function contentRevision(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 32);
}

// Search and reading share the same ordered text. Keep all visible paragraphs,
// including fee explanations, examples, tables and links in the last chapter.
function documentFor(articleId: string) {
  const article = publicArticles().get(articleId);
  if (!article) return;
  const cached = documents.get(articleId);
  if (cached) return cached;
  const url = WISE + getArticleRoute(article);
  const { lead, body } = splitArticleLead(article.content);
  // Build the directory and text from the same visible lines so that a
  // heading in an HTML comment, embed or code block cannot shift the index.
  const clean = (lead + "\n" + body)
    .replace(/<!--[\s\S]*?(?:-->|$)/g, "")
    .replace(/<(iframe|script|style)\b[\s\S]*?(?:<\/\1>|\/>|$)/gi, "");
  let fence = "";
  const lines = clean.split("\n").filter(line => {
    const marker = line.trimStart().match(/^(`{3,}|~{3,})/)?.[1];
    if (!marker) return !fence;
    if (!fence) fence = marker;
    else if (marker.startsWith(fence)) fence = "";
    return false;
  });
  const toc = extractToc(lines.join("\n")).filter(h => h.level <= 2);
  const headings: Section[] = toc.length ? [
    { section: 0, title: "开篇", url },
    ...toc.map((h, i) => ({ section: i + 1, title: plainArticleText(h.text), url: url + "#" + h.id })),
  ] : [{ section: 1, title: "正文", url }];
  const blocks = headings.map(() => [] as string[]);
  const sources = new Map<number, Source[]>();
  let index = 0;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line === ">" || /^---$|^\|[\s:|-]+\|$/.test(line)) continue;
    if (/^#{1,2}\s+./.test(line) && index < headings.length - 1) {
      index++;
      continue;
    }
    const card = registrationCard(line);
    const visible = card ? [card.title, card.benefitText].filter(Boolean).join(" · ") :
      line.replace(/!\[([^\]]*)\]\([^)]+\)/g, (_, label) => label ? "〔图示 " + label + "〕" : "")
        .replace(/^(?:#{3,4}|>)\s+/, "");
    const text = plainArticleText(visible);
    if (!text) continue;
    blocks[index].push(text);
    if (!line.includes("](") || card) continue;
    const section = headings[index].section;
    const refs = sources.get(section) ?? [];
    for (const ref of referencesIn(line)) {
      if (!refs.some(r => r.url === ref.url)) refs.push(ref);
    }
    for (const [, path] of line.matchAll(/(?<!!)\[[^\]]+\]\((\/articles\/[^)\s]+)\)/g)) {
      const linkedId = getArticleIdByPath(path.split(/[?#]/)[0]);
      const linked = linkedId && publicArticles().get(linkedId);
      if (!linked || refs.some(r => r.articleId === linked.id)) continue;
      refs.push({ articleId: linked.id, title: plainArticleText(linked.title), url: WISE + getArticleRoute(linked) });
    }
    if (refs.length) sources.set(section, refs);
  }
  const chapters = headings.map((heading,i) => ({ ...heading, text: blocks[i].join("\n") }))
    .filter(c => c.section !== 0 || c.text);
  const guide = publicGuide(article);
  const revision = contentRevision([
    articleId, url, plainArticleText(article.title), plainArticleText(article.summary), article.date, article.updated,
    guide, chapters, [...sources],
  ]);
  const doc = { chapters, sources, revision, guide };
  documents.set(articleId, doc);
  return doc;
}

export function articleRevision(articleId: string) {
  return documentFor(articleId)?.revision;
}

export function articleChapters(articleId: string): Chapter[] {
  return documentFor(articleId)?.chapters ?? [];
}

export function articleSections(articleId: string): Section[] {
  return articleChapters(articleId).filter(c => c.section > 0).map(({section, title, url}) => ({section, title, url}));
}

function queryTerms(query: string) {
  const words = query.normalize("NFKC").toLowerCase()
    .replace(/出入金|入出金/g, "入金 出金 提现")
    .replace(/\b(?:p2p|c2c)\b/g, " c2c p2p ")
    .replace(/安不安全|是否安全/g, "安全")
    .replace(/20\d\d\s*年|请问|还有|什么|哪些|怎么|如何|是不是|是否|可以|进行|方式|以及/g, " ")
    .match(/[a-z0-9]+|[一-鿿]+/g) ?? [];
  return [...new Set(words.flatMap(word => /^[一-鿿]{3,}$/.test(word)
    ? Array.from({ length: word.length - 1 }, (_, i) => word.slice(i, i + 2))
    : [word]))];
}

function readingLinks(article: AnyArticle, articles: AnyArticle[]) {
  const primary = getPrimaryArticleSeries(article.id);
  const state = primary && getSeriesReadingState(primary, articles, article.id);
  const link = (chapter: SeriesReadingState["next"]) =>
    chapter?.articleId && chapter.href && publicArticles().has(chapter.articleId) ? { articleId: chapter.articleId, read: { articleId: chapter.articleId }, title: plainArticleText(chapter.title), url: WISE + chapter.href } : undefined;
  return {
    series: primary && state ? {
      id: primary.id, title: plainArticleText(primary.title), url: WISE + state.overviewHref,
      previous: link(state.previous), next: link(state.next),
    } : undefined,
    related: getArticleReadingRecommendations(article, articles).articles.map(a => ({
      articleId: a.id, read: { articleId: a.id }, title: plainArticleText(a.title), url: WISE + a.href, reason: plainArticleText(a.reason),
    })),
  };
}

type ReadInput = { articleId: string; section?: number; query?: string; page?: number; revision?: string };

// Pack complete chapters when possible. For a long chapter, preserve every
// character across pages, preferring paragraph boundaries to mid-sentence cuts.
const pageBudget = 8000;
function readingPages(chapters: Chapter[]) {
  const pages: (Chapter & { offset: number })[][] = [[]];
  let used = 0;
  for (const chapter of chapters) {
    let offset = 0;
    do {
      const rest = chapter.text.length - offset;
      if (used && rest > pageBudget - used) { pages.push([]); used = 0; }
      let end = offset + Math.min(pageBudget, rest);
      if (end < chapter.text.length) {
        const newline = chapter.text.lastIndexOf("\n", end - 1);
        if (newline > offset + pageBudget / 2) end = newline + 1;
        if (/[\uD800-\uDBFF]/.test(chapter.text[end - 1])) end--;
      }
      pages[pages.length - 1].push({ ...chapter, offset, text: chapter.text.slice(offset, end) });
      used += end - offset;
      offset = end;
    } while (offset < chapter.text.length);
  }
  return pages;
}

export function readArticle({ articleId, section, query, page = 1, revision }: ReadInput) {
  const articles = publicArticles();
  const article = articles.get(articleId);
  const doc = documentFor(articleId);
  if (!article || !doc) throw new ToolError("找不到已发布的文章，请使用检索返回的文章 ID。");
  if (revision && revision !== doc.revision) {
    throw new ToolError("文章内容已更新，请只传 articleId 重新读取最新目录和正文。");
  }
  const chapters = doc.chapters;
  if (section !== undefined && !chapters.some(s => s.section === section)) {
    throw new ToolError("章节不存在，请按文章目录选择编号。");
  }
  const terms = queryTerms(query ?? "");
  const score = (text: string) => {
    const value = text.normalize("NFKC").toLowerCase();
    return terms.filter(term => value.includes(term)).length;
  };
  // A requested chapter takes precedence over query terms, even if the
  // original question was phrased differently from the actual text.
  const matches = section !== undefined ? chapters.filter(c => c.section === section) : !query ? chapters :
    chapters.map(c => ({ c, score: 2 * score(c.title) + score(c.text) }))
      .filter(row => row.score).sort((a,b) => b.score - a.score).map(row => row.c);
  const pages = readingPages(matches);
  const current = pages[page - 1];
  if (!current || !Number.isInteger(page)) throw new ToolError("页码不存在，请使用上次返回的 nextPage 继续阅读。");
  const introduction = current.find(p => p.section === 0)?.text ?? "";
  const passages = current.filter(p => p.section !== 0);
  const refs = current.flatMap(c => doc.sources.get(c.section) ?? []);
  const references = refs.filter((ref, i) => refs.findIndex(r => r.url === ref.url) === i);
  const title = plainArticleText(article.title);
  const url = WISE + getArticleRoute(article);
  const profile = getArticleLearningProfile(articleId);
  const sections = articleSections(articleId);
  const scope = section !== undefined ? "section" : query ? "matches" : "article";
  const nextPage = page < pages.length ? { articleId, section, query, page: page + 1, revision: doc.revision } : undefined;
  const progress = pages.length > 1 ? "，第 " + page + " / " + pages.length + " 页" : "";
  const status = !matches.length ? "未命中正文，请查看目录或用 fullRead 读全文" :
    (scope === "section" ? matches[0].title : scope === "article" ? "全文" : "正文命中 " + matches.length + " 处") + progress;
  return {
    summary: "《" + title + "》" + status + (nextPage ? "，请用 nextPage 继续阅读。" : "。"),
    data: {
      articleId, title, url, revision: doc.revision, summary: plainArticleText(article.summary), date: article.date, updated: article.updated,
      directory: profile && { question: plainArticleText(profile.question), solution: plainArticleText(profile.solution) },
      guide: doc.guide,
      scope, page, pageCount: pages.length, nextPage, fullRead: { articleId }, hasIntroduction: chapters[0]?.section === 0,
      introduction, sections, passages,
      references: references.map(ref => ref.articleId ? { ...ref, read: { articleId: ref.articleId } } : ref),
      ...readingLinks(article, [...articles.values()]),
    },
    sources: [{ title, url }, ...passages.filter(p => p.url !== url).map(({ title, url }) => ({ title, url })), ...references],
    asOf: article.updated || article.date || null,
  } satisfies ToolResult;
}
