import { getCategoryByPath } from "./article-taxonomy";
import { isWiseInvestHref, normalizePath, resolveSavedContentItem } from "./content-access";

export function resolveAccountSavedContentItem(href: string) {
  const item = resolveSavedContentItem(href);
  if (item) return item;

  if (!isWiseInvestHref(href)) return;
  const category = getCategoryByPath(normalizePath(href).split("?")[0]);
  if (category) return {
    contentType: "ARTICLE_CATEGORY" as const,
    contentKey: category.id,
    href: category.entryPath,
    title: category.title,
    summary: category.description,
  };
}
