import type { AnyArticle } from "./articles";
import { channelBenefitDate } from "./registration-benefits";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const updateWindowMs = 30 * 24 * 60 * 60 * 1_000;

export function wasAccountArticlePublished(article: Pick<AnyArticle, "date">, today: string) {
  return datePattern.test(article.date) && article.date <= today;
}

export function collectRecentArticleUpdates<T extends Pick<AnyArticle, "categoryId" | "date" | "updated">>(
  articles: readonly T[],
  now: Date,
) {
  const today = channelBenefitDate(now);
  const cutoff = channelBenefitDate(new Date(now.getTime() - updateWindowMs));

  return articles.flatMap(article => {
    if (!wasAccountArticlePublished(article, today) || article.categoryId === "offers" || article.categoryId === "VIP") return [];
    const updated = article.updated && datePattern.test(article.updated) &&
      article.updated > article.date && article.updated <= today ? article.updated : null;
    const date = updated ?? article.date;
    if (date < cutoff) return [];
    return [{ article, kind: updated ? "updated" as const : "published" as const, date }];
  }).sort((first, second) => second.date.localeCompare(first.date));
}
