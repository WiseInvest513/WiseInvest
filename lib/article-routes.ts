import registry from "./article-url-registry.json";
import { genUid } from "./article-uid";

export type ArticleUrlEntry = { slug: string; legacyPaths: string[]; storageKey: string };
export const articleUrlRegistry: Readonly<Record<string, ArticleUrlEntry>> = registry;
const entryFor = (id: string) => Object.hasOwn(articleUrlRegistry, id) ? articleUrlRegistry[id] : undefined;
const entries = Object.entries(articleUrlRegistry);
const byPath = new Map(entries.flatMap(([id, entry]) =>
  [`/articles/${entry.slug}`, ...entry.legacyPaths].map(path => [path, id] as const)));

/** Browser-safe; IDs, bookmarks and reading progress stay independent of public URLs. */
export function getArticleRoute(article: { id: string; categoryId?: string; slug?: string }): string {
  const slug = entryFor(article.id)?.slug ?? article.slug;
  if (slug) return `/articles/${slug}`;
  // Unpublished fixtures/metadata may still reference a legacy article. The
  // repository gate requires an explicit slug for every published article.
  return `/articles/${article.categoryId}/${genUid(article.id)}`;
}

export function getArticleIdByPath(pathname: string): string | undefined {
  return byPath.get(pathname.replace(/\/$/, ""));
}

export function getArticleStorageKey(article: { id: string; categoryId?: string; slug?: string }): string {
  return entryFor(article.id)?.storageKey ?? getArticleRoute(article);
}

export function getArticlePaths(article: { id: string; categoryId?: string; slug?: string }): string[] {
  return [...new Set([getArticleRoute(article), ...(entryFor(article.id)?.legacyPaths ?? []),
    ...(article.categoryId ? [`/articles/${article.categoryId}/${genUid(article.id)}`] : [])])];
}

/** Normalize only owned article links; preserve series context and heading anchors. */
export function canonicalArticleHref(href: string): string {
  if (!href.startsWith("/") && !/^https?:\/\//.test(href)) return href;
  if (href.startsWith("//")) return href;
  try {
    const url = new URL(href, "https://www.wise-invest.org");
    if (url.username || url.password || !["www.wise-invest.org", "wise-invest.org", "localhost", "127.0.0.1"].includes(url.hostname)) return href;
    const id = getArticleIdByPath(url.pathname);
    return id ? `${getArticleRoute({ id })}${url.search}${url.hash}` : href;
  } catch { return href; }
}

export function withArticleQuery(path: string, query: Record<string, string | string[] | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, item);
  }
  return path + (params.size ? `?${params}` : "");
}
