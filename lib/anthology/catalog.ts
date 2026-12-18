import { knowledgeBaseMetadata } from "./metadata";
import type { ArticleMetadata } from "./types";

export const authors = [
  { id: "buffett", name: "巴菲特", english: "Warren Buffett", topic: "股东信与股东大会" },
  { id: "munger", name: "查理·芒格", english: "Charlie Munger", topic: "多元思维与判断" },
  { id: "duan", name: "段永平", english: "Duan Yongping", topic: "商业逻辑与投资" },
  { id: "lilu", name: "李录", english: "Li Lu", topic: "价值投资与现代化" },
] as const;

export const formats = ["股东信", "演讲", "访谈", "股东大会", "问答", "语录", "文章与书单"] as const;
export const pageSize = 12;
type Format = typeof formats[number];
export type Entry = ArticleMetadata & {
  path: string;
  person: string;
  category: string;
  kind: Format;
  author: string;
};

function classify(item: ArticleMetadata, path: string): Format {
  if (item.years) return "股东信";
  if (/股东大会|年会/.test(item.title)) return "股东大会";
  if (/专访|访谈|对话|对谈|采访/.test(item.title)) return "访谈";
  if (/问答|53问|答.*学生问|见面会/.test(item.title)) return "问答";
  if (/语录|名言/.test(item.title)) return "语录";
  if (/演讲|讲话/.test(item.title) || path.includes("/speeches/")) return "演讲";
  return "文章与书单";
}

// Metadata is the allowlist. No URL input is ever used to construct a filesystem path.
export const entries: Entry[] = knowledgeBaseMetadata.flatMap(section =>
  section.authors.flatMap(author => author.categories.flatMap(category =>
    category.articles.map(item => {
      const path = item.path ?? "buffett/meetings/" + item.id + ".docx";
      const person = path.split("/")[0];
      return {
        ...item, path, person, category: category.name, kind: classify(item, path),
        author: authors.find(p => p.id === person)?.name ?? author.name,
      };
    })
  ))
);

function latestYear(item: Entry) {
  return item.years?.at(-1) ?? Number(item.title.match(/(?:19|20)\d\d/)?.[0] ?? 0);
}
entries.sort((a, b) => latestYear(b) - latestYear(a));

export const readings = [
  {
    id: "buffett-2022-business-ownership", year: 2022, title: "把持仓看成企业的一部分",
    anchor: "查理和我选择的不是股票，我们选择的是公司。",
    source: "https://www.berkshirehathaway.com/letters/2022ltr.pdf",
  },
  {
    id: "buffett-1996-circle-of-competence", year: 1996, title: "集中之前，先确认能力圈",
    anchor: "能力圈范围的大小不重要，重要的是你知道它的边界。",
    source: "https://www.berkshirehathaway.com/letters/1996.html",
  },
  {
    id: "buffett-1983-disclosure-boundaries", year: 1983, title: "把披露动作与投资动机分开",
    anchor: "我们仅在法令规定范围内讨论我们在股票上的进出",
    source: "https://www.berkshirehathaway.com/letters/1983.html",
  },
];

export type Query = Record<string, string | string[] | undefined>;
export type Filters = {
  person?: string;
  category?: string;
  kind?: string;
  q?: string;
  page?: string;
  saved?: string;
};

export function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[\s·]/g, "");
}

export function resolveLocation(params: Query) {
  const get = (name: string) => {
    const value = params[name];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const name = get("person") || get("author");
  const person = authors.find(p => [p.id, p.name, p.english].some(alias => normalize(alias) === normalize(name)));
  const file = get("file");
  const id = get("id") || get("article");
  const entry = file
    ? entries.find(item => item.path === file)
    : entries.find(item => item.id === id);
  const reading = readings.find(r => r.id === get("reading") && entry?.years?.includes(r.year));
  const year = reading?.year ?? (get("year") ? Number(get("year")) : entry?.years?.at(-1));
  const invalid = (params.file !== undefined || !!id) && !entry || !entry && !!name && !person ||
    !!entry && year !== undefined && !entry.years?.includes(year);
  const from = authors.find(p => p.id === get("from"));
  const filters: Filters = {
    person: get("from") === "all" ? undefined : from?.id ?? entry?.person ?? person?.id,
    category: get("category") || undefined,
    kind: formats.find(kind => kind === get("kind")),
    q: get("q").slice(0, 100) || undefined,
    page: /^[1-9]\d{0,3}$/.test(get("page")) ? get("page") : undefined,
    saved: get("saved") === "1" ? "1" : undefined,
  };
  // A shared file can be several pages into its author's collection.
  if (entry && !filters.page && !filters.q && !filters.saved && entry.person === filters.person) {
    const index = entries.filter(e => e.person === entry.person &&
      (!filters.kind || e.kind === filters.kind) && (!filters.category || e.category === filters.category)).indexOf(entry);
    if (index >= pageSize) filters.page = String(1 + Math.floor(index / pageSize));
  }
  return { filters, entry, reading, year, invalid };
}

export function directoryHref(filters: Filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  return params.size ? "/anthology?" + params : "/anthology";
}

export function documentHref(item: Entry, year?: number, reading?: string, back?: Filters) {
  const params = new URLSearchParams({ person: item.person, file: item.path });
  if (year) params.set("year", String(year));
  if (reading) params.set("reading", reading);
  if (back) {
    if (!back.person) params.set("from", "all");
    else if (back.person !== item.person) params.set("from", back.person);
    for (const [key, value] of Object.entries(back)) if (key !== "person" && value) params.set(key, value);
  }
  return "/anthology?" + params;
}

// Old main-site hashes are IDs. HOLD also emitted #person/encoded-full-path.
export function legacyHashHref(hash: string) {
  let raw: string;
  try { raw = decodeURIComponent(hash.slice(1)); } catch { return; }
  const [person, ...parts] = raw.split("/");
  const found = entries.find(e => e.id === raw || e.path === raw || e.path === parts.join("/"));
  if (found) return documentHref(found);
  if (authors.some(p => p.id === person)) {
    return parts.length ? "/anthology?" + new URLSearchParams({ person, file: parts.join("/") }) : directoryHref({ person });
  }
}

export function letterText(content: string, year: number) {
  return content.split(/(?=^## \d{4}年巴菲特致股东的信)/m)
    .find(text => text.startsWith("## " + year + "年巴菲特致股东的信"))?.trim();
}
