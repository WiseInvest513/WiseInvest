import type { MarketStory } from "@/lib/market-notes";
import type { MarketRelease } from "@/lib/market-releases";
import { financials, indicators, storySubjects } from "./market-subjects";
import { questionKeywords } from "./question-keywords";

export const sections = { all:"全部", earnings:"美股财报", data:"宏观数据", policy:"宏观政策" };
export type DailyParams = Record<string, string | string[] | undefined>;
export const pageSize = 10;
export type DailyFilters = ReturnType<typeof parseFilters>;

function value(raw: DailyParams, key: string) {
  const s = raw[key];
  return typeof s === "string" ? s.trim().slice(0,80) : "";
}

export function parseFilters(raw: DailyParams) {
  const category = value(raw,"category");
  const month = value(raw,"month");
  const page = Number(value(raw,"page"));
  return {
    q: value(raw,"q"), tag: value(raw,"tag"),
    category: Object.hasOwn(sections,category) ? category as keyof typeof sections : "all" as const,
    month: /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : "",
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

export function queryString(filters: DailyFilters) {
  const p = new URLSearchParams();
  if (filters.category !== "all") p.set("category",filters.category);
  if (filters.month) p.set("month",filters.month);
  if (filters.tag) p.set("tag",filters.tag);
  if (filters.q) p.set("q",filters.q);
  if (filters.page > 1) p.set("page",String(filters.page));
  return p.size ? "?" + p.toString() : "";
}

function normalized(s: string) {
  return s.normalize("NFKC").toLowerCase().replace(/\s+/g,"");
}

const subjectAliases = new Map(questionKeywords.flatMap(({ slug, aliases }) =>
  indicators.has(slug) || financials.has(slug) ? aliases.map(word => [normalized(word), slug] as const) : []));

// Use the same company names for the archive filter and its reading links.
function companyNames({ event, lead, slug }: MarketStory) {
  if (event.category !== "美股财报") return [];
  const company = event.title.match(/^(.+?)[（(]([A-Z.]+)[）)]/);
  if (!company) return [];
  const [, name, symbol] = company;
  const names = new Set([name, symbol]);
  const englishName = slug?.match(/^([a-z-]+)-fy\d{4}-q[1-4]$/)?.[1];
  if (englishName) names.add(englishName.replaceAll("-", " "));
  for (const tag of lead.tags ?? []) {
    if (tag.includes(name) || tag.split(/\s+/).includes(symbol)) names.add(tag);
  }
  return [...names];
}

export function matchesCompany(story: MarketStory, query: string) {
  const company = normalized(query).replace(/财报$/, "");
  return companyNames(story).some(name => normalized(name) === company);
}

// Historical releases share a date page, but each has its own subject and title.
export function directory(stories: MarketStory[], archive: readonly MarketRelease[], params: DailyParams, topicSlug?: string) {
  const filters = parseFilters(params);
  const subject = filters.q && (topicSlug ?? subjectAliases.get(normalized(filters.q)));
  const keywords = filters.q.split(/\s+/).map(normalized);
  const months = new Set<string>();
  const counts = {all:0, earnings:0, data:0, policy:0};
  function matches(category: Exclude<keyof typeof sections,"all">, date:string, tags:string[], fields:string[], subjectMatch?: boolean) {
    months.add(date.slice(0,7));
    if (filters.month && !date.startsWith(filters.month)) return false;
    const haystack = normalized([date,sections[category], ...tags, ...fields].join(" "));
    if (subject ? !subjectMatch : !keywords.every(word => haystack.includes(word))) return false;
    // Switching a category clears the tag, but keeps the month and search.
    counts.all++;
    counts[category]++;
    if (filters.tag && !tags.includes(filters.tag)) return false;
    return filters.category === "all" || category === filters.category;
  }
  const posts = stories.filter(story => {
    const { event, lead, entries } = story;
    return matches(event.category === "美股财报" ? "earnings" : event.category === "经济数据" ? "data" : "policy",
      event.date, lead.tags ?? [], [event.title, ...entries.flatMap(n=>[n.title,n.summary]),
        ...companyNames(story).map(name => name + "财报")],
      subject ? storySubjects(story).includes(subject) : undefined);
  });
  const history = archive.filter(a => matches(a.topic === "美股财报" ? "earnings" : a.topic === "美联储" ? "policy" : "data",
    a.date,[a.topic],[a.title,a.summary], subject ? indicators.get(subject) === a.topic : undefined));
  const total = posts.length + history.length;
  const pages = Math.max(1,Math.ceil(total / pageSize));
  filters.page = Math.min(pages,filters.page);
  const offset = (filters.page-1)*pageSize;
  return { filters, counts, total, pages, months: [...months].sort().reverse(),
    posts: posts.slice(offset,offset+pageSize),
    history: history.slice(Math.max(0,offset-posts.length),Math.max(0,offset+pageSize-posts.length)) };
}
