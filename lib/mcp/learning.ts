import { getArticleIdByPath, getArticleRoute } from "@/lib/article-routes";
import { TICKS, ToolError, WISE, type ToolResult } from "./core";
import lessons from "./learning-catalog.json";
import { publicArticles } from "./public-articles";

type Lesson = typeof lessons[number];
function overview({ id, title, summary, path }: Lesson) {
  return { id, title, summary, url: TICKS + path + "#" + id };
}

// Build subject names and reading order from the published curriculum. A
// synonym denotes a subject, never a whole question or a prewritten reply.
const courses = [...new Set(lessons.map(l => l.course))].map(title => {
  const subject = title.replace(/^从零读懂|入门$/g, "").trim();
  const units = lessons.filter(l => l.course === title);
  return { subject, path: units[0].path, units };
});
const subjects = (s: string) => s.normalize("NFKC").toLowerCase()
  .replace(/美国股票|美國股票/g, "美股").replace(/加密(?:资产|货币)?|数字货币|币圈|crypto\b/g, "加密资产")
  .replace(/(?:美股)?期权/g, "美股期权").replace(/\s+/g, "");

export function exactSubject(query: string) {
  const word = subjects(query);
  return courses.find(c => word === subjects(c.subject));
}

export function matchCourses(query: string) {
  const normalized = subjects(query);
  let rest = normalized;
  // Prefer the longest label: 美股期权 is its own course.
  const matches = [...courses].sort((a, b) => b.subject.length - a.subject.length).filter(c => {
    const word = subjects(c.subject);
    if (!word || !rest.includes(word)) return false;
    rest = rest.replaceAll(word, " ");
    return true;
  });
  return matches.sort((a, b) => normalized.indexOf(subjects(a.subject)) - normalized.indexOf(subjects(b.subject)));
}

export function entryLessons(matches: typeof courses, limit: number) {
  // One first lesson per subject before any second lessons.
  return matches.flatMap(m => m.units.slice(0, limit).map((lesson, i) => ({ lesson, i })))
    .sort((a, b) => a.i - b.i).slice(0, limit).map(({ lesson }) => overview(lesson));
}

export function exactLesson(query: string) {
  const hit = lessons.find(l => l.title === query.trim());
  return hit && overview(hit);
}

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase()
    .replace(/纳斯达克|nasdaq|\bndx\b/g, "纳指").replace(/s\s*&\s*p|\bspx\b/g, "标普")
    .replace(/比特币/g, "btc").replace(/以太币|以太坊/g, "eth")
    .replace(/认购期权|看涨期权/g, "call").replace(/认沽期权|看跌期权/g, "put")
    .replace(/希腊字母/g, "greeks")
    .replace(/手续费|费率/g, "费用").replace(/隐波/g, "隐含波动率")
    .replace(/为什么|是什么|怎样|怎么|如何|什么|多少|可以|需要|哪些|有没有|适合|了解|我们|请问|关于|课程|入门|学习|教程|一下|现在|到底/g, " ")
    .replace(/最近|以前|这些|这几|刚刚|怎么看待|多少|现在|一样吗|一个|有什么|方面|哪些|是不是|还要|其实|有关|如何|用户/g, " ")
    .replace(/\s+/g, " ").trim();
}

function termsOf(text: string) {
  const terms = new Set<string>();
  for (const token of text.match(/[a-z][a-z0-9]*|[一-鿿]{2,}/g) ?? []) {
    if (/^[a-z]/.test(token)) terms.add(token);
    else for (let i = 0; i < token.length - 1; i++) terms.add(token.slice(i, i + 2));
  }
  return terms;
}

const index = lessons.map(lesson => {
  const title = normalize(lesson.title + " " + lesson.shortTitle);
  const body = normalize(lesson.text);
  return {
    lesson, title, body, headings: termsOf(title), words: termsOf(body),
    course: termsOf(normalize(lesson.course)),
  };
});

/** Only published course text enters search. Quiz options, examples and
 * headings are indexed together so a question can be traced to its lesson. */
export function findLessons(query: string, limit = 4) {
  if (limit < 1) return [];
  const phrase = normalize(query);
  if (/^(?:wiseticks\s*)?(?:学习中心|学习路线|课程目录|全部课程|学习)$/i.test(query.trim())) {
    return lessons.filter((row, i) => row.path !== lessons[i-1]?.path).slice(0, limit).map(overview);
  }
  const course = exactSubject(phrase);
  if (course) return course.units.slice(0, limit).map(overview);
  if (/^(?:合约|永续合约|合约交易|futures)$/.test(phrase)) return [];
  const terms = [...termsOf(phrase)];
  if (!terms.length) return [];
  // Three incidental word pairs in a long question often match unrelated lessons.
  const required = terms.length < 12 ? Math.min(3, Math.ceil(terms.length * 0.4)) : Math.min(6, Math.floor(terms.length / 4));
  const ranked = index.flatMap(({ lesson, title, body, headings, words, course }) => {
    const exact = lesson.title === query || lesson.shortTitle === query;
    const matched = terms.filter(term => headings.has(term) || words.has(term) || course.has(term));
    if (!exact && !body.includes(phrase) && matched.length < required) return [];
    if (!exact && terms.some(t => ["btc", "eth", "call", "put", "greeks"].includes(t) && !matched.includes(t))) return [];
    const score = matched.reduce((total, term) =>
      total + (headings.has(term) ? 5 : 0) + (words.has(term) ? 2 : 0) + (course.has(term) ? 1 : 0), 0);
    return [{ lesson, score: score + (exact ? 100 : title.includes(phrase) ? 20 : body.includes(phrase) ? 12 : 0) }];
  });
  return ranked.sort((a, b) => b.score - a.score).slice(0, limit).map(item => overview(item.lesson));
}

function readingLink(link: Lesson["links"][number]) {
  const url = new URL(link.url);
  if (url.origin !== WISE || url.pathname.startsWith("/articles/series/")) return link;
  const articleId = getArticleIdByPath(url.pathname);
  const article = articleId && publicArticles().get(articleId);
  if (!article) return;
  return { title: article.title, url: WISE + getArticleRoute(article), articleId, read: { articleId } };
}

export function readLesson(id: string) {
  const position = lessons.findIndex(lesson => lesson.id === id);
  const lesson = lessons[position];
  if (!lesson) throw new ToolError("未找到公开课程，请使用检索结果中的课程章节 ID。");
  const adjacent = (i: number) => lessons[i]?.path === lesson.path
    ? { ...overview(lessons[i]), read: { lessonId: lessons[i].id } } : undefined;
  const links = lesson.links.map(readingLink).filter(link => !!link);
  const { title, url } = overview(lesson);
  return {
    summary: lesson.summary,
    data: {
      id, title, url, course: lesson.course, text: lesson.text, links,
      previous: adjacent(position - 1), next: adjacent(position + 1),
    },
    sources: [{ title, url }, ...links.map(({ title, url }) => ({ title, url }))],
    asOf: lesson.updated,
    warnings: ["学习内容含教学案例，产品资格、费用和行情请另查对应来源与日期。"],
  } satisfies ToolResult;
}
