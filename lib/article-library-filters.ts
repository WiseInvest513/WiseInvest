import { articleBelongsToNode, getTaxonomyNode, taxonomyFilterIds } from "./article-taxonomy";
import { getSearchResults } from "./site-search";

export type ArticleLibrarySort = "" | "newest" | "shortest" | "longest";
export type ArticleLibraryFilters = { topic: string; sort: ArticleLibrarySort };

export function readArticleLibraryFilters(search: string, validCategoryIds: readonly string[]) {
  const params = new URLSearchParams(search);
  const topic = params.get("topic") ?? "";
  const sort = params.get("sort") ?? "";
  return {
    q: params.get("q") ?? "",
    topic: [...validCategoryIds, ...taxonomyFilterIds].includes(topic) ? topic : "",
    sort: (["newest", "shortest", "longest"].includes(sort) ? sort : "") as ArticleLibrarySort,
  };
}

/** Only edit library-owned parameters; keep route, subcategory and other context. */
export function updateArticleLibrarySearch(search: string, patch: Partial<{ q: string; topic: string; sort: ArticleLibrarySort }>) {
  const params = new URLSearchParams(search);
  for (const key of ["q", "topic", "sort"] as const) {
    const value = patch[key];
    if (value === undefined) continue;
    if (value.trim()) params.set(key, value);
    else params.delete(key);
  }
  return params.toString();
}

type FilterableArticle = { id: string; title: string; summary: string; categoryId: string; subcategoryId?: string; date?: string; readTime?: number };
type FilterOptions = {
  query?: string;
  linkedArticleIds?: readonly string[];
  topic?: string;
  categoryId?: string;
  taxonomyId?: string;
  subcategoryId?: string;
  sort?: ArticleLibrarySort;
  categoryNames?: Readonly<Record<string, string>>;
  defaultOrder?: readonly string[];
};

export function filterArticleLibrary<T extends FilterableArticle>(articles: readonly T[], options: FilterOptions): T[] {
  const query = options.query?.trim().toLowerCase() ?? "";
  // Searching is site-wide; a topic filter explicitly narrows those results.
  const categoryId = query ? options.topic : options.taxonomyId || options.categoryId || options.topic;
  // Explicit legacy categoryId keeps its original meaning even when a domain
  // has the same name (crypto/offers). New directory callers pass taxonomyId.
  const isTaxonomy = query
    ? Boolean(categoryId && getTaxonomyNode(categoryId))
    : options.taxonomyId ? true
      : options.categoryId ? false
        : Boolean(categoryId && getTaxonomyNode(categoryId));
  const eligible = articles.filter(article => (!categoryId || (isTaxonomy ? articleBelongsToNode(article.id, categoryId) : article.categoryId === categoryId))
    && (query || !options.subcategoryId || article.subcategoryId === options.subcategoryId));
  // The full article results use the same aliases and relevance as the search
  // dialog, without its preview limit. Explicit date/read-time sorting still wins.
  const filtered = query ? getSearchResults(eligible.map(article => ({
    id: article.id, articleId: article.id, label: article.title, description: article.summary,
    searchText: `${article.categoryId} ${options.categoryNames?.[article.categoryId] ?? ""}`,
    group: "文章教程" as const, priority: 70, article,
  })), query, { preview: false, linkedIds: options.linkedArticleIds }).items.map(item => item.article) : eligible;
  const date = (article: T) => {
    const value = Date.parse(article.date ?? "");
    return Number.isFinite(value) ? value : -Infinity;
  };
  if (options.sort === "newest" || (!options.sort && categoryId === "offers")) return filtered.sort((a, b) => date(b) - date(a));
  if (options.sort === "shortest" || options.sort === "longest") {
    const direction = options.sort === "shortest" ? 1 : -1;
    return filtered.sort((a, b) => {
      const aKnown = Boolean(a.readTime && a.readTime > 0), bKnown = Boolean(b.readTime && b.readTime > 0);
      if (aKnown !== bKnown) return aKnown ? -1 : 1;
      return aKnown && bKnown ? direction * (a.readTime! - b.readTime!) : 0;
    });
  }
  if (!query && options.defaultOrder?.length) {
    const order = new Map(options.defaultOrder.map((id, index) => [id, index]));
    return filtered.sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity));
  }
  return filtered;
}

export function getSeriesAvailability(series: { chapters: readonly { articleId?: string }[]; existingArticleId?: string }, availableIds: ReadonlySet<string>) {
  const chapterIds = new Set(series.chapters.flatMap(chapter => chapter.articleId && availableIds.has(chapter.articleId) ? [chapter.articleId] : []));
  const hasExisting = Boolean(series.existingArticleId && availableIds.has(series.existingArticleId));
  const readableIds = new Set(chapterIds);
  if (hasExisting) readableIds.add(series.existingArticleId!);
  return { readableCount: readableIds.size, chapterCount: chapterIds.size, hasExisting };
}
