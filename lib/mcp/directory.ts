import { matchCourses } from "./learning";
import { articleSeries } from "@/lib/article-library";
import { getArticleTags } from "@/lib/article-learning-catalog";
import { getArticleRoute } from "@/lib/articles";
import { ToolError, WISE, TICKS } from "./core";
import { articleRevision, contentRevision, plainArticleText } from "./reader";
import { publicArticles } from "./public-articles";
import lessons from "./learning-catalog.json";

const byLessonId = new Map(lessons.map(l => [l.id, l]));

type Entry = { title: string; url: string; read: { articleId: string } | { lessonId: string }; stage?: string };
type Collection = { id: string; title: string; entries: Entry[]; revision?: string };

// The same publication boundary as search and read. No drafts, reserved
// series slots or unpublished link targets enter the client's browsing tree.
function buildDirectory() {
  const byId = new Map<string, Collection>();
  const entries = new Map<string, Entry>();
  function add(id: string, title: string, row: Entry) {
    const group = byId.get(id) ?? { id, title, entries: [] as Entry[] };
    group.entries.push(row);
    byId.set(id, group);
  }
  for (const l of lessons) {
    add("course:" + l.path.split("/").pop(), l.course,
      { title: l.title, url: TICKS + l.path + "#" + l.id, read: { lessonId: l.id } });
  }
  for (const a of publicArticles().values()) {
    const entry = { title: plainArticleText(a.title), url: WISE + getArticleRoute(a), read: { articleId: a.id } };
    entries.set(a.id, entry);
    for (const tag of getArticleTags(a.id)) add("tag:" + tag.id, tag.name, entry);
  }
  for (const s of articleSeries) {
    const included = new Set<string>();
    for (const c of s.chapters) {
      if (!c.articleId || included.has(c.articleId)) continue;
      const entry = entries.get(c.articleId);
      if (!entry) continue;
      included.add(c.articleId);
      add("series:" + s.id, s.title, { ...entry, stage: s.stages?.find(t => t.id === c.stageId)?.title });
    }
    if (s.existingArticleId && !included.has(s.existingArticleId)) {
      const guide = entries.get(s.existingArticleId);
      if (guide) add("series:" + s.id, s.title, guide);
    }
  }
  return byId;
}

let collections: ReturnType<typeof buildDirectory> | undefined;
function readingDirectory() {
  return collections ??= buildDirectory();
}
const fold = (s: string) => s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
const indexSource = { title: "Wise Invest 文章中心", url: WISE + "/articles" };
const courseSource = { title: "WiseTicks 学习中心", url: TICKS + "/learn" };

export function browseDirectory(args: {
  collection?: string; query?: string; page?: number; limit?: number; revision?: string;
}, tools: {name: string; title: string}[]) {
  const { collection, query, page = 1, limit = 12, revision } = args;
  const directory = readingDirectory();
  if (!collection) {
    const keyword = fold(query ?? "");
    // Keep the initial tool context small. More specific facets appear on
    // keyword lookup and on each article in a collection.
    const subjects = new Set(keyword ? matchCourses(keyword).map(c => "course:" + c.path.split("/").pop()) : []);
    const groups = [...directory.values()].filter(g => keyword
      ? subjects.has(g.id) || fold(g.title).includes(keyword) || g.id.toLowerCase().includes(keyword)
      : !g.id.startsWith("tag:") || g.id.startsWith("tag:domain-"));
    const items = groups.map(g => ({ title: g.title, count: g.entries.length, browse: { kind: "directory", collection: g.id } }));
    const size = args.limit ?? Math.max(1, items.length);
    const stamp = contentRevision([keyword, items]);
    if (revision && stamp !== revision) throw new ToolError("目录已更新，请从第一页重新读取。");
    const pageCount = Math.max(1, Math.ceil(items.length / size));
    if (page > pageCount) throw new ToolError("目录页码不存在，请使用 nextPage。");
    const nextPage = page < pageCount ? { kind: "directory", query, page: page + 1, limit: size, revision: stamp } : undefined;
    return {
      summary: items.length ? "按 browse 打开系列、标签或课程，再按 read 读原文。数据工具参数见 tools/list。" : "未找到对应目录，可省略 query 列出总目录。",
      data: {
        collections: items.slice((page - 1) * size, page * size), total: items.length,
        page, pageCount, nextPage, revision: stamp, tools, catalog: { kind: "catalog" },
      },
      sources: [indexSource, courseSource],
    };
  }
  if (query) throw new ToolError("按目录浏览时只传 collection 和可选的分页参数。");
  const group = directory.get(collection);
  if (!group) throw new ToolError("未找到公开集合，请先用 kind=directory 获取目录。");
  const stamp = group.revision ??= contentRevision([collection, group.title, group.entries.map(e => {
    const read = e.read;
    return "articleId" in read ? [e, articleRevision(read.articleId), getArticleTags(read.articleId)]
      : [e, byLessonId.get(read.lessonId)];
  })]);
  if (revision && stamp !== revision) throw new ToolError("集合已更新，请从第一页重新读取。");
  const total = group.entries.length;
  const pageCount = Math.ceil(total / limit);
  if (page > pageCount) throw new ToolError("集合页码不存在，请使用 nextPage。");
  const items = group.entries.slice((page - 1) * limit, page * limit).map(item => {
    const read = item.read;
    if ("lessonId" in read) return { ...item, date: byLessonId.get(read.lessonId)?.updated };
    const article = publicArticles().get(read.articleId)!;
    const tags = getArticleTags(read.articleId).map(t => ({ title: t.name, browse: { kind: "directory", collection: "tag:" + t.id } }));
    return { ...item, date: article.updated || article.date, tags };
  });
  const nextPage = page < pageCount ? { kind: "directory", collection, page: page + 1, limit, revision: stamp } : undefined;
  return {
    summary: group.title + "，共 " + total + " 项。用 read 阅读正文。",
    data: { title: group.title, items, total, page, pageCount, revision: stamp, nextPage },
    sources: items.map(({ title, url }) => ({ title, url })),
  };
}
